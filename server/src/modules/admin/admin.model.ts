import { PrismaClient, AccountStatus, MerchantStatus } from "@prisma/client";

const prisma = new PrismaClient();

export async function getAdminStats() {
  const [totalUsers, totalMerchants, pendingMerchants, totalTransactions, totalVolume, totalWalletBalance] = await Promise.all([
    prisma.user.count({ where: { role: "USER" } }),
    prisma.merchantProfile.count({ where: { status: "ACTIVE" } }),
    prisma.merchantProfile.count({ where: { status: "PENDING_VERIFICATION" } }),
    prisma.transaction.count(),
    prisma.transaction.aggregate({
      where: { status: "COMPLETED" },
      _sum: { amount: true },
    }),
    prisma.wallet.aggregate({
      _sum: { balance: true },
    }),
  ]);

  return {
    totalUsers,
    totalMerchants,
    pendingMerchants,
    totalTransactions,
    totalVolume: totalVolume._sum.amount?.toNumber() || 0,
    totalWalletBalance: totalWalletBalance._sum.balance?.toNumber() || 0,
  };
}

export async function listUsers(page = 1, limit = 20, search?: string, status?: AccountStatus) {
  const where: any = {};
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
      { phone: { contains: search, mode: "insensitive" } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        wallet: { select: { balance: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    items: items.map((u) => ({
      ...u,
      walletBalance: u.wallet?.balance.toNumber() || 0,
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function updateUserStatus(userId: string, status: AccountStatus) {
  return prisma.user.update({
    where: { id: userId },
    data: { status },
  });
}

export async function listMerchants(page = 1, limit = 20, status?: MerchantStatus) {
  const where: any = {};
  if (status) where.status = status;

  const [items, total] = await Promise.all([
    prisma.merchantProfile.findMany({
      where,
      include: {
        user: { select: { name: true, email: true, phone: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.merchantProfile.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function updateMerchantStatus(merchantId: string, status: MerchantStatus) {
  return prisma.merchantProfile.update({
    where: { id: merchantId },
    data: { status },
  });
}

export async function listSystemTransactions(page = 1, limit = 20) {
  const [items, total] = await Promise.all([
    prisma.transaction.findMany({
      include: {
        initiatedBy: { select: { name: true, email: true } },
        senderWallet: { include: { user: { select: { name: true } } } },
        receiverWallet: { include: { user: { select: { name: true } } } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.transaction.count(),
  ]);

  return {
    items: items.map((t) => ({
      id: t.id,
      type: t.type,
      status: t.status,
      amount: t.amount.toNumber(),
      note: t.note,
      createdAt: t.createdAt,
      initiatedBy: t.initiatedBy,
      senderName: t.senderWallet.user?.name || "System",
      receiverName: t.receiverWallet.user?.name || "System",
    })),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}
