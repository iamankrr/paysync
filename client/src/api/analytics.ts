import type { DailySeries, InsightsData, MonthlyPoint } from "../types/analytics";
import { api } from "./client";

export async function getDailySeriesRequest(month: string): Promise<DailySeries> {
  const res = await api.get<{ data: DailySeries }>("/analytics/daily", { params: { month } });
  return res.data.data;
}

export async function getMonthlySeriesRequest(months: number): Promise<MonthlyPoint[]> {
  const res = await api.get<{ data: { months: MonthlyPoint[] } }>("/analytics/monthly", { params: { months } });
  return res.data.data.months;
}

export async function getInsightsRequest(month: string): Promise<InsightsData> {
  const res = await api.get<{ data: InsightsData }>("/analytics/insights", { params: { month } });
  return res.data.data;
}
