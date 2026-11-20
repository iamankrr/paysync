export type BudgetStatusName = "OK" | "WARNING" | "EXCEEDED";

export interface BudgetItem {
  id: string;
  category: string;
  label: string;
  limit: string;
  spent: string;
  remaining: string;
  percent: number;
  status: BudgetStatusName;
}

export interface BudgetAlert {
  category: string;
  label: string;
  status: "WARNING" | "EXCEEDED";
  message: string;
}

export interface BudgetStatus {
  month: string;
  budgets: BudgetItem[];
  alerts: BudgetAlert[];
}

export interface DailyPoint {
  date: string;
  income: string;
  expense: string;
}

export interface DailySeries {
  month: string;
  days: DailyPoint[];
  totals: { income: string; expense: string };
}

export interface MonthlyPoint {
  month: string;
  income: string;
  expense: string;
  net: string;
}

export type InsightType = "success" | "info" | "warning";

export interface InsightItem {
  id: string;
  type: InsightType;
  title: string;
  message: string;
}

export interface InsightsData {
  month: string;
  generatedBy: "rules";
  insights: InsightItem[];
}
