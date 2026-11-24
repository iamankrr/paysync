import { api } from "./client";
import type { NotificationList } from "../types/notifications";

export async function getNotificationsRequest(limit = 30): Promise<NotificationList> {
  const res = await api.get<{ data: NotificationList }>("/notifications", { params: { limit } });
  return res.data.data;
}

export async function markNotificationReadRequest(id: string): Promise<void> {
  await api.post(`/notifications/${id}/read`);
}

export async function markAllNotificationsReadRequest(): Promise<void> {
  await api.post("/notifications/read-all");
}
