import { api } from "./client";

export interface AdminStats {
  totalUsers: number;
  totalMerchants: number;
  pendingMerchants: number;
  totalTransactions: number;
  totalVolume: number;
  totalWalletBalance: number;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: "USER" | "MERCHANT" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED";
  createdAt: string;
  walletBalance: number;
}

export interface AdminMerchant {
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
  user: {
    name: string;
    email: string;
    phone?: string;
  };
}

export interface SystemTransaction {
  id: string;
  type: string;
  status: string;
  amount: number;
  note?: string;
  createdAt: string;
  senderName: string;
  receiverName: string;
  initiatedBy: {
    name: string;
    email: string;
  };
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const res = await api.get<{ data: AdminStats }>("/admin/stats");
  return res.data.data;
}

export async function getAdminUsers(page = 1, limit = 20, search?: string, status?: string): Promise<PaginatedResult<AdminUser>> {
  const res = await api.get<{ data: PaginatedResult<AdminUser> }>("/admin/users", {
    params: { page, limit, search, status },
  });
  return res.data.data;
}

export async function updateUserStatus(id: string, status: "ACTIVE" | "SUSPENDED"): Promise<AdminUser> {
  const res = await api.patch<{ data: AdminUser }>(`/admin/users/${id}/status`, { status });
  return res.data.data;
}

export async function getAdminMerchants(page = 1, limit = 20, status?: string): Promise<PaginatedResult<AdminMerchant>> {
  const res = await api.get<{ data: PaginatedResult<AdminMerchant> }>("/admin/merchants", {
    params: { page, limit, status },
  });
  return res.data.data;
}

export async function updateMerchantStatus(id: string, status: "ACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION"): Promise<AdminMerchant> {
  const res = await api.patch<{ data: AdminMerchant }>(`/admin/merchants/${id}/status`, { status });
  return res.data.data;
}

export async function getSystemTransactions(page = 1, limit = 20): Promise<PaginatedResult<SystemTransaction>> {
  const res = await api.get<{ data: PaginatedResult<SystemTransaction> }>("/admin/transactions", {
    params: { page, limit },
  });
  return res.data.data;
}
