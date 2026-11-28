import { Prisma } from "@prisma/client";
import { ApiError } from "../../utils/ApiError";

export interface CoreTransferParams {
  senderWalletId: string;
  receiverWalletId: string;
  initiatedById: string;
  amount: Prisma.Decimal;
  note?: string;
  idempotencyKey?: string;
  type?: "TRANSFER" | "REFUND";
  refundOfId?: string;
}

/**
 * Ek chalte hue DB transaction (tx) ke ANDAR paisa move karta hai:
 * wallets lock (id order), balance check, Transaction row, balance update, double-entry ledger.
 * Caller ka $transaction commit/rollback karta hai. Pehle se chal rahe sendMoney ko ye change nahi karta.
 */
export async function transferInTx(tx: Prisma.TransactionClient, p: CoreTransferParams) {
  await tx.$queryRaw`
    SELECT id FROM wallets
    WHERE id IN (${Prisma.join([p.senderWalletId, p.receiverWalletId])})
    ORDER BY id
    FOR UPDATE`;

  const locked = await tx.wallet.findUniqueOrThrow({ where: { id: p.senderWalletId } });
  if (locked.balance.lessThan(p.amount)) {
    throw new ApiError(422, "Insufficient balance");
  }

  const txn = await tx.transaction.create({
    data: {
      type: p.type ?? "TRANSFER",
      status: "COMPLETED",
      amount: p.amount,
      senderWalletId: p.senderWalletId,
      receiverWalletId: p.receiverWalletId,
      initiatedById: p.initiatedById,
      note: p.note,
      idempotencyKey: p.idempotencyKey,
      refundOfId: p.refundOfId,
    },
    select: { id: true, type: true, status: true, amount: true, note: true, createdAt: true },
  });

  const updatedSender = await tx.wallet.update({
    where: { id: p.senderWalletId },
    data: { balance: { decrement: p.amount } },
  });
  const updatedReceiver = await tx.wallet.update({
    where: { id: p.receiverWalletId },
    data: { balance: { increment: p.amount } },
  });

  await tx.ledgerEntry.createMany({
    data: [
      { transactionId: txn.id, walletId: p.senderWalletId, type: "DEBIT", amount: p.amount, balanceAfter: updatedSender.balance },
      { transactionId: txn.id, walletId: p.receiverWalletId, type: "CREDIT", amount: p.amount, balanceAfter: updatedReceiver.balance },
    ],
  });

  return { transaction: txn, balanceAfter: updatedSender.balance };
}
