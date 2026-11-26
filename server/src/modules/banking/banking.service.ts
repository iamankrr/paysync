import { createHash } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { AddAccountInput, WithdrawInput } from "./banking.schema";

const MAX_ACCOUNTS = 5;

const accountSelect = {
  id: true,
  bankName: true,
  holderName: true,
  ifsc: true,
  last4: true,
  isDefault: true,
  createdAt: true,
} satisfies Prisma.BankAccountSelect;

const txnSelect = {
  id: true,
  type: true,
  status: true,
  amount: true,
  note: true,
  createdAt: true,
} satisfies Prisma.TransactionSelect;

type TxnRow = Prisma.TransactionGetPayload<{ select: typeof txnSelect }>;

export interface WithdrawResult {
  transaction: TxnRow;
  balance: Prisma.Decimal;
  account: { bankName: string; last4: string };
  replayed: boolean;
}

export function listAccounts(userId: string) {
  // Default account always comes first
  return prisma.bankAccount.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    select: accountSelect,
  });
}

// Poora account number kabhi store nahi hota. Sirf last 4 digits + ek hash (duplicate rokne ke liye)
export async function addAccount(userId: string, input: AddAccountInput) {
  const count = await prisma.bankAccount.count({ where: { userId } });
  if (count >= MAX_ACCOUNTS) {
    throw new ApiError(422, `You can link up to ${MAX_ACCOUNTS} bank accounts`);
  }
  const fingerprint = createHash("sha256").update(`${input.ifsc}:${input.accountNumber}`).digest("hex");
  try {
    return await prisma.bankAccount.create({
      data: {
        userId,
        bankName: input.bankName,
        holderName: input.holderName,
        ifsc: input.ifsc,
        last4: input.accountNumber.slice(-4),
        fingerprint,
        // The first linked account is the default
        isDefault: count === 0,
      },
      select: accountSelect,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError(409, "This bank account is already linked");
    }
    throw error;
  }
}

export async function removeAccount(userId: string, accountId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const account = await tx.bankAccount.findFirst({ where: { id: accountId, userId }, select: { id: true, isDefault: true } });
    if (!account) {
      throw new ApiError(404, "Bank account not found");
    }
    await tx.bankAccount.delete({ where: { id: account.id } });
    // If the default was removed, the oldest remaining account takes over
    if (account.isDefault) {
      const next = await tx.bankAccount.findFirst({ where: { userId }, orderBy: { createdAt: "asc" }, select: { id: true } });
      if (next) {
        await tx.bankAccount.update({ where: { id: next.id }, data: { isDefault: true } });
      }
    }
  });
}

export async function setDefaultAccount(userId: string, accountId: string) {
  return prisma.$transaction(async (tx) => {
    const account = await tx.bankAccount.findFirst({ where: { id: accountId, userId }, select: { id: true } });
    if (!account) {
      throw new ApiError(404, "Bank account not found");
    }
    await tx.bankAccount.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
    return tx.bankAccount.update({ where: { id: account.id }, data: { isDefault: true }, select: accountSelect });
  });
}

function findByKey(userId: string, key: string) {
  return prisma.transaction.findUnique({
    where: { initiatedById_idempotencyKey: { initiatedById: userId, idempotencyKey: key } },
    select: txnSelect,
  });
}

async function replay(userId: string, existing: TxnRow, amount: Prisma.Decimal): Promise<WithdrawResult> {
  if (existing.type !== "WITHDRAWAL" || !existing.amount.equals(amount)) {
    throw new ApiError(422, "This Idempotency-Key was already used for a different request");
  }
  const wallet = await prisma.wallet.findUniqueOrThrow({ where: { userId } });
  return { transaction: existing, balance: wallet.balance, account: parseNote(existing.note), replayed: true };
}

// Note ka format "Withdrawal to <bank> ••<last4>", isi se replay mein account dikhate hain
function parseNote(note: string | null): { bankName: string; last4: string } {
  const m = /^Withdrawal to (.+) ••(\d{4})$/.exec(note ?? "");
  return { bankName: m?.[1] ?? "Bank", last4: m?.[2] ?? "" };
}

export async function withdraw(
  userId: string,
  input: WithdrawInput,
  idempotencyKey?: string,
): Promise<WithdrawResult> {
  const amount = new Prisma.Decimal(input.amount.toFixed(2));

  if (idempotencyKey) {
    const existing = await findByKey(userId, idempotencyKey);
    if (existing) return replay(userId, existing, amount);
  }

  const account = await prisma.bankAccount.findFirst({
    where: { id: input.bankAccountId, userId },
    select: { bankName: true, last4: true },
  });
  if (!account) {
    throw new ApiError(404, "Bank account not found");
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const userWallet = await tx.wallet.findUnique({ where: { userId } });
      const systemWallet = await tx.wallet.findFirst({ where: { type: "SYSTEM" } });
      if (!userWallet || !systemWallet) {
        throw new ApiError(500, "Wallet setup incomplete");
      }

      // Dono wallets lock, hamesha id ke order mein
      await tx.$queryRaw`
        SELECT id FROM wallets
        WHERE id IN (${Prisma.join([userWallet.id, systemWallet.id])})
        ORDER BY id
        FOR UPDATE`;

      const locked = await tx.wallet.findUniqueOrThrow({ where: { id: userWallet.id } });
      if (locked.balance.lessThan(amount)) {
        throw new ApiError(422, "Insufficient balance");
      }

      const txn = await tx.transaction.create({
        data: {
          type: "WITHDRAWAL",
          status: "COMPLETED",
          amount,
          senderWalletId: userWallet.id,
          receiverWalletId: systemWallet.id,
          initiatedById: userId,
          note: `Withdrawal to ${account.bankName} ••${account.last4}`,
          idempotencyKey,
        },
        select: txnSelect,
      });

      const updatedUser = await tx.wallet.update({
        where: { id: userWallet.id },
        data: { balance: { decrement: amount } },
      });
      const updatedSystem = await tx.wallet.update({
        where: { id: systemWallet.id },
        data: { balance: { increment: amount } },
      });

      await tx.ledgerEntry.createMany({
        data: [
          {
            transactionId: txn.id,
            walletId: userWallet.id,
            type: "DEBIT",
            amount,
            balanceAfter: updatedUser.balance,
          },
          {
            transactionId: txn.id,
            walletId: systemWallet.id,
            type: "CREDIT",
            amount,
            balanceAfter: updatedSystem.balance,
          },
        ],
      });

      return { transaction: txn, balance: updatedUser.balance, account, replayed: false };
    });
  } catch (error) {
    if (
      idempotencyKey &&
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await findByKey(userId, idempotencyKey);
      if (existing) return replay(userId, existing, amount);
    }
    throw error;
  }
}
