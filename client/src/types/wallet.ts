export interface WalletInfo {
  id: string;
  balance: string;
  currency: string;
  updatedAt: string;
}

export type TransactionType = "TOPUP" | "TRANSFER" | "REFUND" | "WITHDRAWAL";
export type TransactionStatus = "PENDING" | "COMPLETED" | "FAILED";

export interface TransactionItem {
  id: string;
  type: TransactionType;
  status: TransactionStatus;
  amount: string;
  note: string | null;
  createdAt: string;
  direction: "DEBIT" | "CREDIT";
  counterparty: string;
  paymentMethod: string;
  gatewayPaymentId: string | null;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface TransactionPage {
  items: TransactionItem[];
  pagination: Pagination;
}

export interface SendPayload {
  to: string;
  amount: number;
  note?: string;
}

export interface SendResult {
  balance: string;
  receiver: { name: string };
  replayed: boolean;
}
