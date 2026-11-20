import { Prisma, TransactionStatus, TransactionType } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";

const txnSelect = {
  id: true,
  type: true,
  status: true,
  amount: true,
  createdAt: true,
} satisfies Prisma.TransactionSelect;

interface TxnSummary {
  id: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: Prisma.Decimal;
  createdAt: Date;
}

export interface TopupResult {
  transaction: TxnSummary;
  balance: Prisma.Decimal;
  replayed: boolean;
}

export async function getWalletByUserId(userId: string) {
  const wallet = await prisma.wallet.findUnique({
    where: { userId },
    select: { id: true, balance: true, currency: true, updatedAt: true },
  });
  if (!wallet) {
    throw new ApiError(404, "Wallet not found");
  }
  return wallet;
}

function findByKey(userId: string, key: string) {
  return prisma.transaction.findUnique({
    where: { initiatedById_idempotencyKey: { initiatedById: userId, idempotencyKey: key } },
    select: txnSelect,
  });
}

// Same key dobara aaye to purana result lauta do, paisa dobara add nahi hoga
async function replay(userId: string, existing: TxnSummary, amount: Prisma.Decimal): Promise<TopupResult> {
  if (existing.type !== "TOPUP" || !existing.amount.equals(amount)) {
    throw new ApiError(422, "This Idempotency-Key was already used for a different request");
  }
  const wallet = await getWalletByUserId(userId);
  return { transaction: existing, balance: wallet.balance, replayed: true };
}

export async function topupWallet(
  userId: string,
  amount: number,
  idempotencyKey?: string,
): Promise<TopupResult> {
  const decimalAmount = new Prisma.Decimal(amount.toFixed(2));

  if (idempotencyKey) {
    const existing = await findByKey(userId, idempotencyKey);
    if (existing) return replay(userId, existing, decimalAmount);
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const userWallet = await tx.wallet.findUnique({ where: { userId } });
      const systemWallet = await tx.wallet.findFirst({ where: { type: "SYSTEM" } });
      if (!userWallet || !systemWallet) {
        throw new ApiError(500, "Wallet setup incomplete");
      }

      // Dono wallets lock. Hamesha id ke order mein, taaki deadlock na ho
      await tx.$queryRaw`
        SELECT id FROM wallets
        WHERE id IN (${Prisma.join([userWallet.id, systemWallet.id])})
        ORDER BY id
        FOR UPDATE`;

      const txn = await tx.transaction.create({
        data: {
          type: "TOPUP",
          status: "COMPLETED",
          amount: decimalAmount,
          senderWalletId: systemWallet.id,
          receiverWalletId: userWallet.id,
          initiatedById: userId,
          note: "Simulated top-up",
          idempotencyKey,
        },
        select: txnSelect,
      });

      const updatedSystem = await tx.wallet.update({
        where: { id: systemWallet.id },
        data: { balance: { decrement: decimalAmount } },
      });
      const updatedUser = await tx.wallet.update({
        where: { id: userWallet.id },
        data: { balance: { increment: decimalAmount } },
      });

      // Double-entry: ek DEBIT aur ek CREDIT, dono barabar
      await tx.ledgerEntry.createMany({
        data: [
          {
            transactionId: txn.id,
            walletId: systemWallet.id,
            type: "DEBIT",
            amount: decimalAmount,
            balanceAfter: updatedSystem.balance,
          },
          {
            transactionId: txn.id,
            walletId: userWallet.id,
            type: "CREDIT",
            amount: decimalAmount,
            balanceAfter: updatedUser.balance,
          },
        ],
      });

      return { transaction: txn, balance: updatedUser.balance, replayed: false };
    });
  } catch (error) {
    // Do requests ek saath same key ke saath aayein: ek jeetegi, doosri yahan aayegi
    if (
      idempotencyKey &&
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await findByKey(userId, idempotencyKey);
      if (existing) return replay(userId, existing, decimalAmount);
    }
    throw error;
  }
}
