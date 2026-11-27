import type { PaymentOrder, SendOrderPayload, SendPaymentOrder, UsedCard, VerifyPaymentPayload, VerifyPaymentResult } from "../types/payments";
import { api } from "./client";

export async function createPaymentOrderRequest(amount: number): Promise<PaymentOrder> {
  const res = await api.post<{ data: PaymentOrder }>("/payments/order", { amount });
  return res.data.data;
}

export async function verifyPaymentRequest(payload: VerifyPaymentPayload): Promise<VerifyPaymentResult> {
  const res = await api.post<{ data: VerifyPaymentResult }>("/payments/verify", payload);
  return res.data.data;
}

export async function createSendOrderRequest(payload: SendOrderPayload): Promise<SendPaymentOrder> {
  const res = await api.post<{ data: SendPaymentOrder }>("/payments/send-order", payload);
  return res.data.data;
}

export async function listUsedCardsRequest(): Promise<UsedCard[]> {
  const res = await api.get<{ data: { cards: UsedCard[] } }>("/payments/cards");
  return res.data.data.cards;
}

export async function removeUsedCardRequest(id: string): Promise<void> {
  await api.delete(`/payments/cards/${id}`);
}
