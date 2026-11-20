import type {
  CreateExpensePayload,
  ExpenseCategory,
  ExpenseFilters,
  ExpenseItem,
  ExpensePage,
  FlowType,
  MonthlySummary,
  UpdateExpensePayload,
} from "../types/expense";
import { api } from "./client";

export async function createExpenseRequest(payload: CreateExpensePayload): Promise<ExpenseItem> {
  const res = await api.post<{ data: { expense: ExpenseItem } }>("/expenses", payload);
  return res.data.data.expense;
}

export async function updateExpenseRequest(id: string, payload: UpdateExpensePayload): Promise<ExpenseItem> {
  const res = await api.patch<{ data: { expense: ExpenseItem } }>(`/expenses/${id}`, payload);
  return res.data.data.expense;
}

export async function deleteExpenseRequest(id: string): Promise<void> {
  await api.delete(`/expenses/${id}`);
}

export async function getExpensesRequest(params: ExpenseFilters): Promise<ExpensePage> {
  const res = await api.get<{ data: ExpensePage }>("/expenses", { params });
  return res.data.data;
}

export async function getSummaryRequest(month?: string): Promise<MonthlySummary> {
  const res = await api.get<{ data: MonthlySummary }>("/expenses/summary", { params: { month } });
  return res.data.data;
}

export async function suggestCategoryRequest(description: string, type: FlowType): Promise<ExpenseCategory> {
  const res = await api.get<{ data: { category: ExpenseCategory } }>("/expenses/suggest-category", {
    params: { description, type },
  });
  return res.data.data.category;
}
