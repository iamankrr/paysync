import { Prisma } from "@prisma/client";
import { NextFunction, Request, Response } from "express";
import { prisma } from "../../config/prisma";
import { notifyUser } from "../notifications/notifications.service";

interface Rule {
  method: string;
  path: RegExp;
  status: (s: number) => boolean;
  action: string;
  meta?: (req: Request, body: Record<string, unknown>) => Record<string, unknown>;
}

const ok = (s: number) => s >= 200 && s < 300;

// In events par user ko turant "security alert" notification milti hai (band nahi hoti)
const SECURITY_ALERTS: Record<string, string> = {
  PIN_SET: "Your payment PIN was set or changed.",
  PIN_REMOVED: "Your payment PIN was removed.",
  DAILY_LIMIT_CHANGED: "Your daily send limit was changed.",
  TWO_FACTOR_ENABLED: "Two-factor authentication was turned on.",
  TWO_FACTOR_DISABLED: "Two-factor authentication was turned off.",
  BACKUP_CODES_REGENERATED: "Your backup codes were regenerated.",
  PASSWORD_CHANGED: "Your password was changed.",
};
const MONEY = /\/(wallet\/send|payments\/send-order|banking\/withdraw|refunds|payment-requests\/[^/]+\/pay|pin\/verify)$/;

const pick = (body: Record<string, unknown>, ...keys: string[]) => {
  const out: Record<string, unknown> = {};
  for (const k of keys) if (body[k] !== undefined) out[k] = body[k];
  return out;
};
const dataOf = (b: Record<string, unknown>): Record<string, unknown> =>
  (b.data && typeof b.data === "object" ? b.data : {}) as Record<string, unknown>;

// Sirf kaam ke security / paise wale events. Password ya PIN kabhi store nahi hota.
const RULES: Rule[] = [
  { method: "POST", path: /\/auth\/login$/, status: ok, action: "LOGIN" },
  { method: "POST", path: /\/2fa\/login$/, status: ok, action: "LOGIN" },
  { method: "POST", path: /\/pin\/set$/, status: ok, action: "PIN_SET" },
  { method: "POST", path: /\/pin\/remove$/, status: ok, action: "PIN_REMOVED" },
  { method: "PUT", path: /\/pin\/limit$/, status: ok, action: "DAILY_LIMIT_CHANGED", meta: (r) => pick(r.body ?? {}, "limit") },
  { method: "POST", path: /\/2fa\/enable$/, status: ok, action: "TWO_FACTOR_ENABLED" },
  { method: "POST", path: /\/2fa\/disable$/, status: ok, action: "TWO_FACTOR_DISABLED" },
  { method: "POST", path: /\/2fa\/regenerate/, status: ok, action: "BACKUP_CODES_REGENERATED" },
  { method: "POST", path: /\/auth\/(change-password|reset-password)$/, status: ok, action: "PASSWORD_CHANGED" },
  { method: "POST", path: /\/wallet\/send$/, status: ok, action: "MONEY_SENT", meta: (r) => pick(r.body ?? {}, "amount") },
  { method: "POST", path: /\/payments\/send-order$/, status: ok, action: "CARD_SEND_STARTED", meta: (r) => pick(r.body ?? {}, "amount") },
  { method: "POST", path: /\/banking\/withdraw$/, status: ok, action: "WITHDRAWAL", meta: (r) => pick(r.body ?? {}, "amount") },
  { method: "POST", path: /\/refunds$/, status: ok, action: "REFUND_SENT", meta: (r) => pick(r.body ?? {}, "amount", "transactionId") },
  { method: "POST", path: /\/payment-requests\/[^/]+\/pay$/, status: ok, action: "REQUEST_PAID" },
];

export function auditMiddleware(req: Request, res: Response, next: NextFunction): void {
  const originalJson = res.json.bind(res);
  res.json = (body?: unknown) => {
    res.locals.auditBody = body;
    return originalJson(body);
  };

  res.on("finish", () => {
    void record(req, res).catch(() => undefined); // audit kabhi request ko fail nahi karta
  });
  next();
}

async function record(req: Request, res: Response): Promise<void> {
  const path = req.originalUrl.split("?")[0] ?? "";
  const status = res.statusCode;
  const body = (res.locals.auditBody ?? {}) as Record<string, unknown>;
  let action: string | undefined;
  let meta: Record<string, unknown> = {};

  const rule = RULES.find((r) => r.method === req.method && r.path.test(path) && r.status(status));
  if (rule) {
    // login ka 200 tabhi "LOGIN" hai jab token mila (2FA challenge ka nahi)
    if (rule.action === "LOGIN" && !dataOf(body).token) return;
    action = rule.action;
    meta = rule.meta ? rule.meta(req, req.body ?? {}) : {};
  } else if (req.method === "POST" && /\/auth\/login$/.test(path) && status === 401) {
    action = "LOGIN_FAILED";
  } else if (req.method === "POST" && /\/2fa\/login$/.test(path) && (status === 401 || status === 429)) {
    action = "TWO_FACTOR_LOGIN_FAILED";
  } else if (MONEY.test(path) && (status === 403 || status === 429) && String(body.message ?? "").includes("PIN")) {
    action = "PIN_FAILED";
  }
  if (!action) return;

  const maybeUser = dataOf(body).user as { id?: string } | undefined;
  let userId: string | undefined = maybeUser?.id ?? req.user?.id;
  if (!userId && action === "LOGIN_FAILED") {
    const email = String((req.body as { email?: unknown } | undefined)?.email ?? "").trim().toLowerCase();
    if (email) {
      const u = await prisma.user.findFirst({ where: { email }, select: { id: true } });
      userId = u?.id;
    }
  }
  const txn = (dataOf(body).transaction as { id?: string } | undefined)?.id;
  if (txn) meta.transactionId = txn;

  const alert = SECURITY_ALERTS[action];
  if (alert && userId) {
    void notifyUser({
      userId,
      type: "SECURITY_ALERT",
      title: "Security alert",
      body: `${alert} If this was not you, change your password now.`,
      link: "/settings",
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: userId ?? null,
      action,
      ip: req.ip ?? null,
      userAgent: (req.header("user-agent") ?? "").slice(0, 200) || null,
      metadata: Object.keys(meta).length ? (meta as Prisma.InputJsonObject) : undefined,
    },
  });
}
