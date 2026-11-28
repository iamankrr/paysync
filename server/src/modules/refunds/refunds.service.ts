import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { notifyMoneyReceived } from "../notifications/notifications.service";
import { transferInTx } from "../wallet/transfer.core";

export const REFUND_WINDOW_DAYS = 90;

const txnSelect = {
  id: true,
  type: true,
  status: true,
  amount: true,
  note: true,
  createdAt: true,
} satisfies Prisma.TransactionSelect;

type Db = Prisma.TransactionClient | typeof prisma;

// Original payment dhundho: sirf wahi user refund kar sakta hai jisne paisa RECEIVE kiya
async function loadRefundable(db: Db, userId: string, transactionId: string) {
  const orig = await db.transaction.findUnique({
    where: { id: transactionId },
    include: {
      senderWallet: { select: { id: true, userId: true, user: { select: { name: true, status: true } } } },
      receiverWallet: { select: { id: true, userId: true } },
    },
  });
  if (!orig || orig.receiverWallet.userId !== userId) {
    throw new ApiError(404, "Payment not found");
  }
  if (orig.type !== "TRANSFER" || orig.status !== "COMPLETED") {
    throw new ApiError(422, "Only completed payments you received can be refunded");
  }
  const ageDays = (Date.now() - orig.createdAt.getTime()) / 86_400_000;
  if (ageDays > REFUND_WINDOW_DAYS) {
    throw new ApiError(422, `Refunds are allowed within ${REFUND_WINDOW_DAYS} days of the payment`);
  }
  if (!orig.senderWallet.userId || orig.senderWallet.user?.status !== "ACTIVE") {
    throw new ApiError(422, "The payer's account is not active");
  }
  const agg = await db.transaction.aggregate({
    _sum: { amount: true },
    where: { refundOfId: orig.id, status: "COMPLETED" },
  });
  const refunded = agg._sum.amount ?? new Prisma.Decimal(0);
  return { orig, refunded, remaining: orig.amount.minus(refunded) };
}

export async function getRefundInfo(userId: string, transactionId: string) {
  const { orig, refunded, remaining } = await loadRefundable(prisma, userId, transactionId);
  return {
    transactionId: orig.id,
    amount: orig.amount,
    refunded,
    remaining,
    refundable: remaining.greaterThan(0),
    payerName: orig.senderWallet.user?.name ?? "",
  };
}

export async function refundTransaction(
  userId: string,
  input: { transactionId: string; amount?: number; reason?: string },
  idempotencyKey?: string,
) {
  const key = idempotencyKey ? `refund:${idempotencyKey}` : undefined;
  if (key) {
    const existing = await prisma.transaction.findUnique({
      where: { initiatedById_idempotencyKey: { initiatedById: userId, idempotencyKey: key } },
      select: { ...txnSelect, refundOfId: true },
    });
    if (existing) {
      if (existing.refundOfId !== input.transactionId) {
        throw new ApiError(422, "This Idempotency-Key was already used for a different request");
      }
      const wallet = await prisma.wallet.findUniqueOrThrow({ where: { userId } });
      return { transaction: existing, balance: wallet.balance, replayed: true };
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    // Original payment row lock: do parallel refunds line mein lagenge, over-refund nahi hoga
    await tx.$queryRaw`SELECT id FROM transactions WHERE id = ${input.transactionId} FOR UPDATE`;
    const { orig, remaining } = await loadRefundable(tx, userId, input.transactionId);

    if (remaining.lessThanOrEqualTo(0)) {
      throw new ApiError(422, "This payment is already fully refunded");
    }
    const amount = input.amount !== undefined ? new Prisma.Decimal(input.amount.toFixed(2)) : remaining;
    if (amount.greaterThan(remaining)) {
      throw new ApiError(422, `You can refund at most ₹${remaining.toFixed(2)} for this payment`);
    }

    const out = await transferInTx(tx, {
      senderWalletId: orig.receiverWallet.id,
      receiverWalletId: orig.senderWallet.id,
      initiatedById: userId,
      amount,
      note: input.reason ? `Refund: ${input.reason}` : "Refund",
      idempotencyKey: key,
      type: "REFUND",
      refundOfId: orig.id,
    });
    return { transaction: out.transaction, balance: out.balanceAfter, payerId: orig.senderWallet.userId, amount };
  });

  if (result.payerId) {
    void notifyMoneyReceived(result.payerId, userId, result.amount, "Refund");
  }
  return { transaction: result.transaction, balance: result.balance, replayed: false };
}
