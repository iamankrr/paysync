import type { Pagination } from "./wallet";

export type FlowType = "INCOME" | "EXPENSE";
export type PaymentMethod = "CASH" | "UPI" | "CARD" | "NET_BANKING" | "WALLET";
export type ExpenseCategory =
  | "FOOD"
  | "GROCERIES"
  | "TRANSPORT"
  | "SHOPPING"
  | "BILLS"
  | "RENT"
  | "ENTERTAINMENT"
  | "HEALTH"
  | "EDUCATION"
  | "TRAVEL"
  | "SUBSCRIPTIONS"
  | "OTHER_EXPENSE"
  | "SALARY"
  | "FREELANCE"
  | "GIFT"
  | "INVESTMENT"
  | "OTHER_INCOME";

export interface ExpenseItem {
  id: string;
  type: FlowType;
  category: ExpenseCategory;
  amount: string;
  description: string | null;
  paymentMethod: PaymentMethod;
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpensePage {
  items: ExpenseItem[];
  pagination: Pagination;
}

export interface CategoryBreakdown {
  category: ExpenseCategory;
  total: string;
  count: number;
  percent: number;
}

export interface MonthlySummary {
  month: string;
  income: string;
  expense: string;
  net: string;
  expenseByCategory: CategoryBreakdown[];
  incomeByCategory: CategoryBreakdown[];
}

export interface ExpenseFilters {
  page: number;
  limit: number;
  type?: FlowType;
  category?: ExpenseCategory;
  paymentMethod?: PaymentMethod;
  search?: string;
  from?: string;
  to?: string;
}

export interface CreateExpensePayload {
  type: FlowType;
  amount: number;
  category?: ExpenseCategory;
  description?: string;
  paymentMethod?: PaymentMethod;
  date?: string;
}

export interface UpdateExpensePayload {
  amount?: number;
  category?: ExpenseCategory;
  description?: string | null;
  paymentMethod?: PaymentMethod;
  date?: string;
}
