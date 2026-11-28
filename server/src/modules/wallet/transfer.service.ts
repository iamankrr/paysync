import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { notifyMoneyReceived } from "../notifications/notifications.service";
import { assertWithinDailyLimit } from "../pin/pin.service";
import { SendInput } from "./transfer.schema";

const txnSelect = {
  id: true,
  type: true,
  status: true,
  amount: true,
  note: true,
  receiverWalletId: true,
  createdAt: true,
} satisfies Prisma.TransactionSelect;

type TxnRow = Prisma.TransactionGetPayload<{ select: typeof txnSelect }>;

export interface SendResult {
  transaction: Omit<TxnRow, "receiverWalletId">;
  balance: Prisma.Decimal;
  receiver: { name: string };
  replayed: boolean;
}

interface Recipient {
  id: string;
  name: string;
  status: string;
  wallet: { id: string } | null;
}

export async function findRecipient(identifier: string): Promise<Recipient | null> {
  const value = identifier.trim();
  const where = value.includes("@") ? { email: value.toLowerCase() } : { phone: value };
  return prisma.user.findFirst({
    where,
    select: { id: true, name: true, status: true, wallet: { select: { id: true } } },
  });
}

function toPublic(txn: TxnRow): Omit<TxnRow, "receiverWalletId"> {
  const { receiverWalletId: _ignored, ...rest } = txn;
  return rest;
}

function findByKey(userId: string, key: string) {
  return prisma.transaction.findUnique({
    where: { initiatedById_idempotencyKey: { initiatedById: userId, idempotencyKey: key } },
    select: txnSelect,
  });
}

async function replay(
  senderId: string,
  existing: TxnRow,
  amount: Prisma.Decimal,
  recipient: Recipient,
): Promise<SendResult> {
  if (
    existing.type !== "TRANSFER" ||
    !existing.amount.equals(amount) ||
    existing.receiverWalletId !== recipient.wallet?.id
  ) {
    throw new ApiError(422, "This Idempotency-Key was already used for a different request");
  }
  const wallet = await prisma.wallet.findUniqueOrThrow({ where: { userId: senderId } });
  return {
    transaction: toPublic(existing),
    balance: wallet.balance,
    receiver: { name: recipient.name },
    replayed: true,
  };
}

export async function sendMoney(
  senderId: string,
  input: SendInput,
  idempotencyKey?: string,
): Promise<SendResult> {
  const amount = new Prisma.Decimal(input.amount.toFixed(2));

  const recipient = await findRecipient(input.to);
  if (!recipient || !recipient.wallet) {
    throw new ApiError(404, "Recipient not found");
  }
  if (recipient.id === senderId) {
    throw new ApiError(400, "You cannot send money to yourself");
  }
  if (recipient.status !== "ACTIVE") {
    throw new ApiError(422, "Recipient account is not active");
  }
  const receiverWalletId = recipient.wallet.id;

  if (idempotencyKey) {
    const existing = await findByKey(senderId, idempotencyKey);
    if (existing) return replay(senderId, existing, amount, recipient);
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const senderWallet = await tx.wallet.findUnique({ where: { userId: senderId } });
      if (!senderWallet) {
        throw new ApiError(500, "Wallet setup incomplete");
      }

      // Dono wallets lock, hamesha id ke order mein (deadlock se bachne ke liye)
      await tx.$queryRaw`
        SELECT id FROM wallets
        WHERE id IN (${Prisma.join([senderWallet.id, receiverWalletId])})
        ORDER BY id
        FOR UPDATE`;

      await assertWithinDailyLimit(tx, senderId, amount);

      // Balance lock ke BAAD padhte hain, taaki latest committed value mile
      const locked = await tx.wallet.findUniqueOrThrow({ where: { id: senderWallet.id } });
      if (locked.balance.lessThan(amount)) {
        throw new ApiError(422, "Insufficient balance");
      }

      const txn = await tx.transaction.create({
        data: {
          type: "TRANSFER",
          status: "COMPLETED",
          amount,
          senderWalletId: senderWallet.id,
          receiverWalletId,
          initiatedById: senderId,
          note: input.note,
          idempotencyKey,
        },
        select: txnSelect,
      });

      const updatedSender = await tx.wallet.update({
        where: { id: senderWallet.id },
        data: { balance: { decrement: amount } },
      });
      const updatedReceiver = await tx.wallet.update({
        where: { id: receiverWalletId },
        data: { balance: { increment: amount } },
      });

      await tx.ledgerEntry.createMany({
        data: [
          {
            transactionId: txn.id,
            walletId: senderWallet.id,
            type: "DEBIT",
            amount,
            balanceAfter: updatedSender.balance,
          },
          {
            transactionId: txn.id,
            walletId: receiverWalletId,
            type: "CREDIT",
            amount,
            balanceAfter: updatedReceiver.balance,
          },
        ],
      });

      return {
        transaction: toPublic(txn),
        balance: updatedSender.balance,
        receiver: { name: recipient.name },
        replayed: false,
      };
    });
    if (!result.replayed) {
      void notifyMoneyReceived(recipient.id, senderId, amount, input.note);
    }
    return result;
  } catch (error) {
    // Same key ki do requests ek saath: ek jeetegi, doosri yahan aayegi
    if (
      idempotencyKey &&
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await findByKey(senderId, idempotencyKey);
      if (existing) return replay(senderId, existing, amount, recipient);
    }
    throw error;
  }
}
