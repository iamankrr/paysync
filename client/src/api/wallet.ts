import type {
  SendPayload,
  SendResult,
  TransactionPage,
  TransactionStatus,
  TransactionType,
  WalletInfo,
} from "../types/wallet";
import { api } from "./client";

export async function getWalletRequest(): Promise<WalletInfo> {
  const res = await api.get<{ data: { wallet: WalletInfo } }>("/wallet");
  return res.data.data.wallet;
}

export async function topupRequest(amount: number, idempotencyKey: string): Promise<{ balance: string }> {
  const res = await api.post<{ data: { balance: string } }>(
    "/wallet/topup",
    { amount },
    { headers: { "Idempotency-Key": idempotencyKey } },
  );
  return res.data.data;
}

export async function lookupRecipientRequest(query: string): Promise<string> {
  const res = await api.get<{ data: { name: string } }>("/wallet/recipient", { params: { query } });
  return res.data.data.name;
}

export async function sendMoneyRequest(payload: SendPayload, idempotencyKey: string): Promise<SendResult> {
  const res = await api.post<{ data: SendResult }>("/wallet/send", payload, {
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return res.data.data;
}

export async function getTransactionsRequest(params: {
  page: number;
  limit: number;
  type?: TransactionType;
  status?: TransactionStatus;
  direction?: "DEBIT" | "CREDIT";
}): Promise<TransactionPage> {
  const res = await api.get<{ data: TransactionPage }>("/wallet/transactions", { params });
  return res.data.data;
}

export interface RecentContact {
  name: string;
  identifier: string;
}

export async function getRecentContactsRequest(): Promise<RecentContact[]> {
  const res = await api.get<{ data: { contacts: RecentContact[] } }>("/wallet/recent-contacts");
  return res.data.data.contacts;
}

export async function downloadStatementRequest(from: string, to: string): Promise<Blob> {
  const res = await api.get<Blob>("/wallet/statement", { params: { from, to }, responseType: "blob" });
  return res.data;
}
