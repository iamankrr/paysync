import { api } from "./client";

export interface NotificationPrefs {
  moneyReceived: boolean;
  requests: boolean;
  securityAlerts: boolean;
}

export async function getNotificationPrefsRequest(): Promise<NotificationPrefs> {
  const res = await api.get<{ data: NotificationPrefs }>("/notification-prefs");
  return res.data.data;
}

export async function saveNotificationPrefsRequest(p: { moneyReceived: boolean; requests: boolean }): Promise<NotificationPrefs> {
  const res = await api.put<{ data: NotificationPrefs }>("/notification-prefs", p);
  return res.data.data;
}
