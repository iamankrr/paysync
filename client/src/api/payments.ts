import type { PaymentOrder, VerifyPaymentPayload, VerifyPaymentResult } from "../types/payments";
import { api } from "./client";

export async function createPaymentOrderRequest(amount: number): Promise<PaymentOrder> {
  const res = await api.post<{ data: PaymentOrder }>("/payments/order", { amount });
  return res.data.data;
}

export async function verifyPaymentRequest(payload: VerifyPaymentPayload): Promise<VerifyPaymentResult> {
  const res = await api.post<{ data: VerifyPaymentResult }>("/payments/verify", payload);
  return res.data.data;
}
