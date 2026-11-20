import { Prisma, TransactionType } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";

export interface HistoryQuery {
  page: number;
  limit: number;
  type?: TransactionType;
}

export async function listTransactions(userId: string, query: HistoryQuery) {
  const wallet = await prisma.wallet.findUnique({ where: { userId }, select: { id: true } });
  if (!wallet) {
    throw new ApiError(404, "Wallet not found");
  }

  // Sirf wahi transactions jisme is user ka wallet sender ya receiver ho
  const where: Prisma.TransactionWhereInput = {
    OR: [{ senderWalletId: wallet.id }, { receiverWalletId: wallet.id }],
    ...(query.type ? { type: query.type } : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true,
        type: true,
        status: true,
        amount: true,
        note: true,
        createdAt: true,
        senderWalletId: true,
        senderWallet: { select: { user: { select: { name: true } } } },
        receiverWallet: { select: { user: { select: { name: true } } } },
      },
    }),
  ]);

  const items = rows.map((t) => {
    const isDebit = t.senderWalletId === wallet.id;
    const otherName = isDebit ? t.receiverWallet.user?.name : t.senderWallet.user?.name;
    return {
      id: t.id,
      type: t.type,
      status: t.status,
      amount: t.amount,
      note: t.note,
      createdAt: t.createdAt,
      direction: isDebit ? ("DEBIT" as const) : ("CREDIT" as const),
      // SYSTEM wallet ka koi user nahi hota (top-up), uska naam PaySync dikhate hain
      counterparty: otherName ?? "PaySync",
    };
  });

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}
