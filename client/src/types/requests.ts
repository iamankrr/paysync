export type RequestStatus = "PENDING" | "PAID" | "DECLINED" | "CANCELLED";

export interface PersonLite {
  id: string;
  name: string;
  email: string;
}

export interface PaymentRequestItem {
  id: string;
  amount: string;
  note: string | null;
  status: RequestStatus;
  createdAt: string;
  respondedAt: string | null;
  requester: PersonLite;
  payer: PersonLite;
}

export interface RequestList {
  requests: PaymentRequestItem[];
  pendingIncoming: number;
}

export interface CreateRequestPayload {
  from: string;
  amount: number;
  note?: string;
}

export interface PayRequestResult {
  request: { id: string; status: RequestStatus };
  balance: string;
  replayed: boolean;
}
