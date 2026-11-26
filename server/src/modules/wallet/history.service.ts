import { Prisma, TransactionStatus, TransactionType } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";

export interface HistoryQuery {
  page: number;
  limit: number;
  type?: TransactionType;
  status?: TransactionStatus;
  direction?: "DEBIT" | "CREDIT";
}

function methodLabel(type: TransactionType, viaGateway: boolean): string {
  if (type === "TOPUP") return viaGateway ? "Razorpay (test mode)" : "Demo top-up";
  if (type === "WITHDRAWAL") return "Bank account (demo)";
  return "PaySync wallet";
}

export async function listTransactions(userId: string, query: HistoryQuery) {
  const wallet = await prisma.wallet.findUnique({ where: { userId }, select: { id: true } });
  if (!wallet) {
    throw new ApiError(404, "Wallet not found");
  }

  // Sirf wahi transactions jisme is user ka wallet sender ya receiver ho
  const side: Prisma.TransactionWhereInput =
    query.direction === "DEBIT"
      ? { senderWalletId: wallet.id }
      : query.direction === "CREDIT"
        ? { receiverWalletId: wallet.id }
        : { OR: [{ senderWalletId: wallet.id }, { receiverWalletId: wallet.id }] };

  const where: Prisma.TransactionWhereInput = {
    ...side,
    ...(query.type ? { type: query.type } : {}),
    ...(query.status ? { status: query.status } : {}),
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

  // Top-ups paid through Razorpay carry the gateway payment id (shown on the receipt)
  const gatewayOrders = await prisma.paymentOrder.findMany({
    where: { transactionId: { in: rows.map((r) => r.id) } },
    select: { transactionId: true, razorpayPaymentId: true },
  });
  const gatewayByTxn = new Map(gatewayOrders.map((o) => [o.transactionId, o.razorpayPaymentId]));

  const items = rows.map((t) => {
    const isDebit = t.senderWalletId === wallet.id;
    const otherName = isDebit ? t.receiverWallet.user?.name : t.senderWallet.user?.name;
    const viaGateway = gatewayByTxn.has(t.id);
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
      paymentMethod: methodLabel(t.type, viaGateway),
      gatewayPaymentId: gatewayByTxn.get(t.id) ?? null,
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
