import { api } from "./client";

export interface AuditEvent {
  id: string;
  action: string;
  ip: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminAuditEvent extends AuditEvent {
  user: { id: string; name: string; email: string } | null;
}

export const ACTION_LABELS: Record<string, string> = {
  LOGIN: "Logged in",
  LOGIN_FAILED: "Failed login attempt",
  TWO_FACTOR_LOGIN_FAILED: "Failed 2FA code",
  PIN_SET: "Payment PIN set or changed",
  PIN_REMOVED: "Payment PIN removed",
  PIN_FAILED: "Wrong payment PIN",
  DAILY_LIMIT_CHANGED: "Daily limit changed",
  TWO_FACTOR_ENABLED: "Two-factor turned on",
  TWO_FACTOR_DISABLED: "Two-factor turned off",
  BACKUP_CODES_REGENERATED: "Backup codes regenerated",
  PASSWORD_CHANGED: "Password changed",
  MONEY_SENT: "Money sent",
  CARD_SEND_STARTED: "Card payment started",
  WITHDRAWAL: "Withdrawal to bank",
  REFUND_SENT: "Refund sent",
  REQUEST_PAID: "Payment request paid",
};

export const RISKY = new Set(["LOGIN_FAILED", "TWO_FACTOR_LOGIN_FAILED", "PIN_FAILED"]);

export async function getMyActivityRequest(): Promise<AuditEvent[]> {
  const res = await api.get<{ data: { items: AuditEvent[] } }>("/audit/mine");
  return res.data.data.items;
}

export async function getAuditLogRequest(params: {
  page: number;
  action?: string;
  email?: string;
}): Promise<{ items: AdminAuditEvent[]; pagination: { page: number; totalPages: number; total: number } }> {
  const res = await api.get<{
    data: { items: AdminAuditEvent[]; pagination: { page: number; totalPages: number; total: number } };
  }>("/audit", { params: { ...params, limit: 25 } });
  return res.data.data;
}
