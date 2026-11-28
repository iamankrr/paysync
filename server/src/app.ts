import cors from "cors";
import helmet from "helmet";
import express, { Request, Response } from "express";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import authRoutes from "./modules/auth/auth.routes";
import pinRoutes from "./modules/pin/pin.routes";
import scheduleRoutes, { internalRouter } from "./modules/schedules/schedule.routes";
import { startScheduler } from "./modules/schedules/schedule.runner";
import prefsRoutes from "./modules/notifications/prefs.routes";
import { auditMiddleware } from "./modules/audit/audit.middleware";
import auditRoutes from "./modules/audit/audit.routes";
import refundRoutes from "./modules/refunds/refunds.routes";
import expenseRoutes from "./modules/expenses/expense.routes";
import walletRoutes from "./modules/wallet/wallet.routes";
import groupRoutes from "./modules/groups/group.routes";
import budgetRoutes from "./modules/budgets/budget.routes";
import analyticsRoutes from "./modules/analytics/analytics.routes";
import subscriptionRoutes from "./modules/subscriptions/subscription.routes";
import assistantRoutes from "./modules/assistant/assistant.routes";
import merchantRoutes from "./modules/merchant/merchant.routes";
import adminRoutes from "./modules/admin/admin.routes";
import requestRoutes from "./modules/requests/requests.routes";
import notificationRoutes from "./modules/notifications/notifications.routes";
import bankingRoutes from "./modules/banking/banking.routes";
import paymentsRoutes from "./modules/payments/payments.routes";
import cardsRoutes from "./modules/cards/cards.routes";
import { razorpayWebhook } from "./modules/payments/payments.webhook";
import { AUTH_PATHS, MONEY_PATHS, authLimiter, bodyErrorHandler, globalLimiter, moneyLimiter } from "./middleware/security";

const app = express();

// Behind Render/Vercel proxies the real client IP is in X-Forwarded-For (needed for rate limiting)
if (env.NODE_ENV === "production") app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL }));
// Razorpay webhook needs the exact raw bytes to check its signature, so it is mounted BEFORE express.json()
app.post("/api/payments/webhook", express.raw({ type: "application/json", limit: "100kb" }), razorpayWebhook);
app.use(express.json({ limit: "100kb" }));
app.use(auditMiddleware);

app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "PaySync API is running",
    data: {
      environment: env.NODE_ENV,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

app.get("/api/health/db", async (_req: Request, res: Response) => {
  try {
    const rows = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
    res.status(200).json({
      success: true,
      message: "Database connected",
      data: { database: rows[0].db },
    });
  } catch (error) {
    console.error("Database health check failed:", error);
    res.status(503).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

app.use("/api", globalLimiter);
app.use(AUTH_PATHS, authLimiter);
app.use(MONEY_PATHS, moneyLimiter);

app.use("/api/auth", authRoutes);
app.use("/api/pin", pinRoutes);
app.use("/api/scheduled-payments", scheduleRoutes);
app.use("/api/internal", internalRouter);
startScheduler();
app.use("/api/notification-prefs", prefsRoutes);
app.use("/api/audit", auditRoutes);
app.use("/api/refunds", refundRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/groups", groupRoutes);
app.use("/api/budgets", budgetRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/merchant", merchantRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payment-requests", requestRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/banking", bankingRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api/cards", cardsRoutes);

app.use(bodyErrorHandler);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
