import { api } from "./client";

export interface PinStatus {
  hasPin: boolean;
  lockedUntil: string | null;
  dailyLimit: number;
  sentToday: number;
  remainingToday: number;
  minLimit: number;
  maxLimit: number;
}

export async function getPinStatusRequest(): Promise<PinStatus> {
  const res = await api.get<{ data: PinStatus }>("/pin/status");
  return res.data.data;
}

export async function setPinRequest(pin: string, password: string): Promise<void> {
  await api.post("/pin/set", { pin, password });
}

export async function removePinRequest(password: string): Promise<void> {
  await api.post("/pin/remove", { password });
}

export async function setLimitRequest(limit: number, password: string): Promise<PinStatus> {
  const res = await api.put<{ data: PinStatus }>("/pin/limit", { limit, password });
  return res.data.data;
}
