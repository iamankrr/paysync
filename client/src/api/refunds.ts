import { api } from "./client";

export interface RefundInfo {
  transactionId: string;
  amount: string;
  refunded: string;
  remaining: string;
  refundable: boolean;
  payerName: string;
}

export async function getRefundInfoRequest(transactionId: string): Promise<RefundInfo> {
  const res = await api.get<{ data: RefundInfo }>(`/refunds/${transactionId}`);
  return res.data.data;
}

export async function refundRequest(
  payload: { transactionId: string; amount?: number; reason?: string },
  idempotencyKey: string,
): Promise<{ balance: string }> {
  const res = await api.post<{ data: { balance: string } }>("/refunds", payload, {
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return res.data.data;
}
