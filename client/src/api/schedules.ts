import { api } from "./client";

export type ScheduleFrequency = "ONCE" | "WEEKLY" | "MONTHLY";
export type ScheduleStatus = "ACTIVE" | "PAUSED" | "COMPLETED" | "CANCELLED";

export interface ScheduledPayment {
  id: string;
  amount: string;
  note: string | null;
  frequency: ScheduleFrequency;
  nextRunAt: string;
  status: ScheduleStatus;
  runCount: number;
  failCount: number;
  lastRunAt: string | null;
  lastError: string | null;
  recipient: { name: string; email: string };
}

export async function listSchedulesRequest(): Promise<ScheduledPayment[]> {
  const res = await api.get<{ data: { schedules: ScheduledPayment[] } }>("/scheduled-payments");
  return res.data.data.schedules;
}

export async function createScheduleRequest(payload: {
  to: string;
  amount: number;
  note?: string;
  frequency: ScheduleFrequency;
  startAt: string;
}): Promise<void> {
  await api.post("/scheduled-payments", payload);
}

export const pauseScheduleRequest = (id: string) => api.post(`/scheduled-payments/${id}/pause`).then(() => undefined);
export const resumeScheduleRequest = (id: string) => api.post(`/scheduled-payments/${id}/resume`).then(() => undefined);
export const cancelScheduleRequest = (id: string) => api.delete(`/scheduled-payments/${id}`).then(() => undefined);
