import type { ErrorRequestHandler, Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { env } from "../config/env";

const isProd = env.NODE_ENV === "production";

const tooMany = (message: string) => ({ success: false, message });

// Same IP + same email share one counter, so one attacker cannot lock out everybody on the same Wi-Fi.
const ipAndEmail = (req: Request): string => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  return `${ipKeyGenerator(req.ip ?? "")}|${email}`;
};

/** Every /api request: generous, only stops floods. */
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: isProd ? 600 : 3000,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: tooMany("Too many requests. Please slow down and try again shortly."),
});

/** Login, forgot/reset/change password: only FAILED attempts count (10 per 15 min per account and IP). */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  skip: (req) => req.method !== "POST",
  keyGenerator: ipAndEmail,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: tooMany("Too many failed attempts. Please wait 15 minutes and try again."),
});

/** Money-moving endpoints (send, top-up, verify, withdraw). */
export const moneyLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: isProd ? 30 : 300,
  skip: (req) => req.method !== "POST",
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: tooMany("Too many payment requests. Please wait a few minutes."),
});

export const AUTH_PATHS = /^\/api\/auth\/(login|signup|register|forgot-password|reset-password|change-password)$/;
export const MONEY_PATHS = /^\/api\/(wallet\/(send|topup)|payments\/(order|send-order|verify)|banking\/withdraw)$/;

/** Turns body-parser errors into proper 4xx answers instead of a generic 500. */
export const bodyErrorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  const type = (err as { type?: string } | null)?.type;
  if (type === "entity.too.large") {
    res.status(413).json({ success: false, message: "Request body is too large" });
    return;
  }
  if (type === "entity.parse.failed") {
    res.status(400).json({ success: false, message: "Invalid JSON in request body" });
    return;
  }
  next(err);
};
