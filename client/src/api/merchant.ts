import { api } from "./client";

export interface MerchantProfile {
  id: string;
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
  status: "PENDING_VERIFICATION" | "ACTIVE" | "SUSPENDED";
  createdAt: string;
  updatedAt: string;
  stats?: MerchantStats;
}

export interface MerchantStats {
  activeQrCodes: number;
  activePaymentLinks: number;
  totalSettlements: number;
  settledAmount: number;
  totalVolume: number;
}

export interface QrCode {
  id: string;
  merchantId: string;
  code: string;
  amount?: number;
  description?: string;
  status: "ACTIVE" | "PAUSED" | "EXPIRED";
  expiresAt?: string;
  scanCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentLink {
  id: string;
  merchantId: string;
  token: string;
  amount: number;
  description: string;
  status: "ACTIVE" | "PAUSED" | "EXPIRED" | "COMPLETED";
  expiresAt?: string;
  customerEmail?: string;
  customerPhone?: string;
  redirectUrl?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Settlement {
  id: string;
  merchantId: string;
  amount: number;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  referenceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function createMerchantProfile(data: {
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
}): Promise<MerchantProfile> {
  const res = await api.post<{ data: MerchantProfile }>("/merchant/profile", data);
  return res.data.data;
}

export async function getMyMerchantProfile(): Promise<MerchantProfile> {
  const res = await api.get<{ data: MerchantProfile }>("/merchant/profile/me");
  return res.data.data;
}

export async function updateMerchantProfile(data: Partial<MerchantProfile>): Promise<MerchantProfile> {
  const res = await api.patch<{ data: MerchantProfile }>("/merchant/profile", data);
  return res.data.data;
}

export async function createQrCode(data: { amount?: number; description?: string; expiresAt?: string }): Promise<QrCode> {
  const res = await api.post<{ data: QrCode }>("/merchant/qr-codes", data);
  return res.data.data;
}

export async function listQrCodes(): Promise<QrCode[]> {
  const res = await api.get<{ data: QrCode[] }>("/merchant/qr-codes");
  return res.data.data;
}

export async function getQrCode(code: string): Promise<QrCode> {
  const res = await api.get<{ data: QrCode }>(`/merchant/qr-codes/${code}`);
  return res.data.data;
}

export async function updateQrCodeStatus(id: string, status: "ACTIVE" | "PAUSED" | "EXPIRED"): Promise<QrCode> {
  const res = await api.patch<{ data: QrCode }>(`/merchant/qr-codes/${id}`, { status });
  return res.data.data;
}

export async function createPaymentLink(data: {
  amount: number;
  description: string;
  expiresAt?: string;
  customerEmail?: string;
  customerPhone?: string;
  redirectUrl?: string;
}): Promise<PaymentLink> {
  const res = await api.post<{ data: PaymentLink }>("/merchant/payment-links", data);
  return res.data.data;
}

export async function listPaymentLinks(page = 1, limit = 20): Promise<PaginatedResponse<PaymentLink>> {
  const res = await api.get<{ data: PaginatedResponse<PaymentLink> }>("/merchant/payment-links", { params: { page, limit } });
  return res.data.data;
}

export async function getPaymentLink(token: string): Promise<PaymentLink> {
  const res = await api.get<{ data: PaymentLink }>(`/merchant/payment-links/${token}`);
  return res.data.data;
}

export async function updatePaymentLinkStatus(id: string, status: "ACTIVE" | "PAUSED" | "EXPIRED" | "COMPLETED"): Promise<PaymentLink> {
  const res = await api.patch<{ data: PaymentLink }>(`/merchant/payment-links/${id}`, { status });
  return res.data.data;
}

export async function listSettlements(page = 1, limit = 20): Promise<PaginatedResponse<Settlement>> {
  const res = await api.get<{ data: PaginatedResponse<Settlement> }>("/merchant/settlements", { params: { page, limit } });
  return res.data.data;
}

export async function getMerchantStats(): Promise<MerchantStats> {
  const res = await api.get<{ data: MerchantStats }>("/merchant/stats");
  return res.data.data;
}

export async function getPublicPaymentLink(token: string): Promise<{ amount: number; description: string; merchantName: string }> {
  const res = await api.get<{ data: { amount: number; description: string; merchantName: string } }>(`/merchant/payment-links/public/${token}`);
  return res.data.data;
}