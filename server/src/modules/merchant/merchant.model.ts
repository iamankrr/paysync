import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export interface CreateMerchantProfileInput {
  userId: string;
  businessName: string;
  businessType: string;
  gstin?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  website?: string;
}

export interface UpdateMerchantProfileInput {
  businessName?: string;
  businessType?: string;
  gstin?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  phone?: string;
  email?: string;
  website?: string;
  status?: "ACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION";
}

export interface CreateQrCodeInput {
  merchantId: string;
  amount?: number;
  description?: string;
  expiresAt?: Date;
}

export interface CreatePaymentLinkInput {
  merchantId: string;
  amount: number;
  description: string;
  expiresAt?: Date;
  customerEmail?: string;
  customerPhone?: string;
  redirectUrl?: string;
}

export async function createMerchantProfile(data: CreateMerchantProfileInput) {
  return prisma.merchantProfile.create({ data });
}

export async function getMerchantProfileByUserId(userId: string) {
  return prisma.merchantProfile.findUnique({ where: { userId } });
}

export async function getMerchantProfileById(id: string) {
  return prisma.merchantProfile.findUnique({ where: { id } });
}

export async function updateMerchantProfile(id: string, data: UpdateMerchantProfileInput) {
  return prisma.merchantProfile.update({ where: { id }, data });
}

export async function createQrCode(data: CreateQrCodeInput) {
  const code = generateQrCode();
  return prisma.merchantQrCode.create({
    data: {
      ...data,
      code,
      status: "ACTIVE",
    },
  });
}

export async function getQrCodesByMerchantId(merchantId: string) {
  return prisma.merchantQrCode.findMany({
    where: { merchantId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getQrCodeByCode(code: string) {
  return prisma.merchantQrCode.findUnique({ where: { code } });
}

export async function updateQrCodeStatus(id: string, status: "ACTIVE" | "PAUSED" | "EXPIRED") {
  return prisma.merchantQrCode.update({ where: { id }, data: { status } });
}

export async function createPaymentLink(data: CreatePaymentLinkInput) {
  const token = generatePaymentToken();
  return prisma.merchantPaymentLink.create({
    data: {
      ...data,
      token,
      status: "ACTIVE",
    },
  });
}

export async function getPaymentLinksByMerchantId(merchantId: string, page = 1, limit = 20) {
  const [items, total] = await Promise.all([
    prisma.merchantPaymentLink.findMany({
      where: { merchantId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.merchantPaymentLink.count({ where: { merchantId } }),
  ]);
  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function getPaymentLinkByToken(token: string) {
  return prisma.merchantPaymentLink.findUnique({
    where: { token },
    include: { merchant: true }
  });
}

export async function updatePaymentLinkStatus(id: string, status: "ACTIVE" | "PAUSED" | "EXPIRED" | "COMPLETED") {
  return prisma.merchantPaymentLink.update({ where: { id }, data: { status } });
}

export async function getSettlementsByMerchantId(merchantId: string, page = 1, limit = 20) {
  const [items, total] = await Promise.all([
    prisma.merchantSettlement.findMany({
      where: { merchantId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.merchantSettlement.count({ where: { merchantId } }),
  ]);
  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export async function createSettlement(data: {
  merchantId: string;
  amount: number;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  referenceId?: string;
}) {
  return prisma.merchantSettlement.create({ data });
}

export async function getMerchantStats(merchantId: string) {
  const [qrCodes, paymentLinks, settlements, totalVolume] = await Promise.all([
    prisma.merchantQrCode.count({ where: { merchantId, status: "ACTIVE" } }),
    prisma.merchantPaymentLink.count({ where: { merchantId, status: "ACTIVE" } }),
    prisma.merchantSettlement.aggregate({
      where: { merchantId, status: "COMPLETED" },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.merchantPaymentLink.aggregate({
      where: { merchantId, status: "COMPLETED" },
      _sum: { amount: true },
    }),
  ]);

  return {
    activeQrCodes: qrCodes,
    activePaymentLinks: paymentLinks,
    totalSettlements: settlements._count,
    settledAmount: settlements._sum.amount?.toNumber() || 0,
    totalVolume: totalVolume._sum.amount?.toNumber() || 0,
  };
}

function generateQrCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "pay_";
  for (let i = 0; i < 16; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function generatePaymentToken(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "plink_";
  for (let i = 0; i < 24; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}