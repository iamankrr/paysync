import { PaymentRequestStatus, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { transferInTx } from "../wallet/transfer.core";
import { findRecipient } from "../wallet/transfer.service";
import { CreateRequestInput } from "./requests.schema";

const MAX_PENDING_OUTGOING = 20;

const requestSelect = {
  id: true,
  amount: true,
  note: true,
  status: true,
  createdAt: true,
  respondedAt: true,
  requester: { select: { id: true, name: true, email: true } },
  payer: { select: { id: true, name: true, email: true } },
} satisfies Prisma.PaymentRequestSelect;

export async function createRequest(requesterId: string, input: CreateRequestInput) {
  const payer = await findRecipient(input.from);
  if (!payer || !payer.wallet) {
    throw new ApiError(404, "Person not found");
  }
  if (payer.id === requesterId) {
    throw new ApiError(400, "You cannot request money from yourself");
  }
  if (payer.status !== "ACTIVE") {
    throw new ApiError(422, "That account is not active");
  }

  const pending = await prisma.paymentRequest.count({ where: { requesterId, status: "PENDING" } });
  if (pending >= MAX_PENDING_OUTGOING) {
    throw new ApiError(422, `You already have ${MAX_PENDING_OUTGOING} pending requests. Cancel some first.`);
  }

  return prisma.paymentRequest.create({
    data: {
      requesterId,
      payerId: payer.id,
      amount: new Prisma.Decimal(input.amount.toFixed(2)),
      note: input.note,
    },
    select: requestSelect,
  });
}

export async function listRequests(
  userId: string,
  box: "incoming" | "outgoing",
  status?: PaymentRequestStatus,
) {
  const requests = await prisma.paymentRequest.findMany({
    where: { ...(box === "incoming" ? { payerId: userId } : { requesterId: userId }), ...(status ? { status } : {}) },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: requestSelect,
  });
  const pendingIncoming = await prisma.paymentRequest.count({ where: { payerId: userId, status: "PENDING" } });
  return { requests, pendingIncoming };
}

export async function payRequest(userId: string, id: string) {
  return prisma.$transaction(async (tx) => {
    // Request row lock: double-click / parallel pay yahin line mein lag jayenge
    await tx.$queryRaw`SELECT id FROM payment_requests WHERE id = ${id} FOR UPDATE`;

    const request = await tx.paymentRequest.findUnique({
      where: { id },
      include: { requester: { select: { id: true, name: true, status: true, wallet: { select: { id: true } } } } },
    });
    // Doosre ki request ko "exist hi nahi karti" bolte hain
    if (!request || request.payerId !== userId) {
      throw new ApiError(404, "Request not found");
    }

    if (request.status === "PAID") {
      const txn = request.transactionId
        ? await tx.transaction.findUnique({
            where: { id: request.transactionId },
            select: { id: true, type: true, status: true, amount: true, note: true, createdAt: true },
          })
        : null;
      const wallet = await tx.wallet.findUniqueOrThrow({ where: { userId } });
      return { request: { id: request.id, status: request.status }, transaction: txn, balance: wallet.balance, replayed: true };
    }
    if (request.status !== "PENDING") {
      throw new ApiError(409, `This request is already ${request.status.toLowerCase()}`);
    }
    if (request.requester.status !== "ACTIVE" || !request.requester.wallet) {
      throw new ApiError(422, "The requester's account is not active");
    }

    const payerWallet = await tx.wallet.findUnique({ where: { userId } });
    if (!payerWallet) {
      throw new ApiError(500, "Wallet setup incomplete");
    }

    const result = await transferInTx(tx, {
      senderWalletId: payerWallet.id,
      receiverWalletId: request.requester.wallet.id,
      initiatedById: userId,
      amount: request.amount,
      note: request.note ? `Payment request: ${request.note}` : "Payment request",
      idempotencyKey: `payreq:${request.id}`,
    });

    await tx.paymentRequest.update({
      where: { id },
      data: { status: "PAID", transactionId: result.transaction.id, respondedAt: new Date() },
    });

    return {
      request: { id: request.id, status: "PAID" as const },
      transaction: result.transaction,
      balance: result.balanceAfter,
      replayed: false,
    };
  });
}

// Decline (payer) ya Cancel (requester): sirf PENDING request hi band ho sakti hai
async function closeRequest(
  userId: string,
  id: string,
  as: "payer" | "requester",
  next: "DECLINED" | "CANCELLED",
) {
  const owner = as === "payer" ? { payerId: userId } : { requesterId: userId };
  const result = await prisma.paymentRequest.updateMany({
    where: { id, ...owner, status: "PENDING" },
    data: { status: next, respondedAt: new Date() },
  });

  if (result.count === 0) {
    const existing = await prisma.paymentRequest.findFirst({ where: { id, ...owner }, select: { status: true } });
    if (!existing) throw new ApiError(404, "Request not found");
    throw new ApiError(409, `This request is already ${existing.status.toLowerCase()}`);
  }
  return prisma.paymentRequest.findUniqueOrThrow({ where: { id }, select: requestSelect });
}

export const declineRequest = (userId: string, id: string) => closeRequest(userId, id, "payer", "DECLINED");
export const cancelRequest = (userId: string, id: string) => closeRequest(userId, id, "requester", "CANCELLED");
