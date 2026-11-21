import type { PaymentMethod } from "../types/expense";
import type {
  CreateSubscriptionPayload,
  SubscriptionList,
  SubscriptionPaymentItem,
  UpdateSubscriptionPayload,
} from "../types/subscription";
import { api } from "./client";

export async function listSubscriptionsRequest(): Promise<SubscriptionList> {
  const res = await api.get<{ data: SubscriptionList }>("/subscriptions");
  return res.data.data;
}

export async function createSubscriptionRequest(payload: CreateSubscriptionPayload): Promise<void> {
  await api.post("/subscriptions", payload);
}

export async function updateSubscriptionRequest(id: string, payload: UpdateSubscriptionPayload): Promise<void> {
  await api.patch(`/subscriptions/${id}`, payload);
}

export async function paySubscriptionRequest(
  id: string,
  payload: { dueDate: string; paymentMethod: PaymentMethod },
): Promise<void> {
  await api.post(`/subscriptions/${id}/pay`, payload);
}

export async function cancelSubscriptionRequest(id: string): Promise<void> {
  await api.post(`/subscriptions/${id}/cancel`);
}

export async function getSubscriptionHistoryRequest(id: string): Promise<SubscriptionPaymentItem[]> {
  const res = await api.get<{ data: { items: SubscriptionPaymentItem[] } }>(`/subscriptions/${id}/history`);
  return res.data.data.items;
}
