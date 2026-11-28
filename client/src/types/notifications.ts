export type NotificationType =
  | "MONEY_RECEIVED"
  | "PAYMENT_REQUEST_RECEIVED"
  | "PAYMENT_REQUEST_PAID"
  | "PAYMENT_REQUEST_DECLINED"
  | "PAYMENT_REQUEST_CANCELLED"
  | "SECURITY_ALERT"
  | "SCHEDULED_PAYMENT";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationList {
  notifications: NotificationItem[];
  unreadCount: number;
}
