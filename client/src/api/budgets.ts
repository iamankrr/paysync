import type { BudgetStatus } from "../types/analytics";
import { api } from "./client";

export async function getBudgetStatusRequest(month?: string): Promise<BudgetStatus> {
  const res = await api.get<{ data: BudgetStatus }>("/budgets", { params: { month } });
  return res.data.data;
}

export async function setBudgetRequest(category: string, limit: number): Promise<void> {
  await api.put("/budgets", { category, limit });
}

export async function deleteBudgetRequest(id: string): Promise<void> {
  await api.delete(`/budgets/${id}`);
}
