import type { CreateRequestPayload, PayRequestResult, PaymentRequestItem, RequestList } from "../types/requests";
import { api } from "./client";

export async function listRequestsApi(box: "incoming" | "outgoing"): Promise<RequestList> {
  const res = await api.get<{ data: RequestList }>("/payment-requests", { params: { box } });
  return res.data.data;
}

export async function createRequestApi(payload: CreateRequestPayload): Promise<PaymentRequestItem> {
  const res = await api.post<{ data: { request: PaymentRequestItem } }>("/payment-requests", payload);
  return res.data.data.request;
}

export async function payRequestApi(id: string): Promise<PayRequestResult> {
  const res = await api.post<{ data: PayRequestResult }>(`/payment-requests/${id}/pay`);
  return res.data.data;
}

export async function declineRequestApi(id: string): Promise<void> {
  await api.post(`/payment-requests/${id}/decline`);
}

export async function cancelRequestApi(id: string): Promise<void> {
  await api.post(`/payment-requests/${id}/cancel`);
}
