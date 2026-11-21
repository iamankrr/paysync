export type BillingCycle = "WEEKLY" | "MONTHLY" | "QUARTERLY" | "YEARLY";
export type DueStatus = "OVERDUE" | "DUE_SOON" | "UPCOMING";

export interface SubscriptionItem {
  id: string;
  name: string;
  amount: string;
  billingCycle: BillingCycle;
  nextPaymentDate: string;
  status: "ACTIVE" | "CANCELLED";
  cancelledAt: string | null;
  monthlyCost: string;
  yearlyCost: string;
  daysUntilDue: number | null;
  dueStatus: DueStatus | null;
  createdAt: string;
}

export interface SubscriptionSummary {
  activeCount: number;
  monthlyCost: string;
  yearlyCost: string;
  dueSoonCount: number;
  overdueCount: number;
}

export interface SubscriptionList {
  today: string;
  summary: SubscriptionSummary;
  items: SubscriptionItem[];
}

export interface SubscriptionPaymentItem {
  id: string;
  amount: string;
  dueDate: string;
  paidAt: string;
}

export interface CreateSubscriptionPayload {
  name: string;
  amount: number;
  billingCycle: BillingCycle;
  nextPaymentDate: string;
}

export interface UpdateSubscriptionPayload {
  name?: string;
  amount?: number;
  billingCycle?: BillingCycle;
  nextPaymentDate?: string;
}
