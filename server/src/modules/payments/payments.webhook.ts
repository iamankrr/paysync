import crypto from "crypto";
import { Request, Response } from "express";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { settleOrder } from "./payments.service";

interface PaymentEntity {
  id?: string;
  order_id?: string;
  amount?: number;
}

interface WebhookEvent {
  event?: string;
  payload?: { payment?: { entity?: PaymentEntity } };
}

// Razorpay signs the exact raw request body with our webhook secret (HMAC SHA256, hex).
function hasValidSignature(raw: Buffer, signature: string): boolean {
  const expected = crypto.createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET).update(raw).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const ignored = (res: Response, why: string) => res.status(200).json({ success: true, message: `Ignored: ${why}` });

// Safety net: if the browser never calls /verify (tab closed, network drop), Razorpay tells us directly.
// Mounted BEFORE express.json() in app.ts, because the signature needs the untouched raw bytes.
export async function razorpayWebhook(req: Request, res: Response): Promise<void> {
  const signature = req.header("X-Razorpay-Signature");
  const raw: unknown = req.body;

  if (!signature || !Buffer.isBuffer(raw) || !hasValidSignature(raw, signature)) {
    res.status(400).json({ success: false, message: "Invalid webhook signature" });
    return;
  }

  let event: WebhookEvent;
  try {
    event = JSON.parse(raw.toString("utf8")) as WebhookEvent;
  } catch {
    res.status(400).json({ success: false, message: "Invalid webhook body" });
    return;
  }

  if (event.event !== "payment.captured" && event.event !== "order.paid") {
    ignored(res, "event type");
    return;
  }

  const payment = event.payload?.payment?.entity;
  if (!payment?.id || !payment.order_id || typeof payment.amount !== "number") {
    ignored(res, "no payment details");
    return;
  }

  const order = await prisma.paymentOrder.findUnique({ where: { razorpayOrderId: payment.order_id } });
  if (!order) {
    // A payment on the same Razorpay account that did not come from PaySync
    ignored(res, "unknown order");
    return;
  }

  // The amount Razorpay says was paid must match the amount we created the order for
  if (!order.amount.mul(100).equals(payment.amount)) {
    console.error(`Webhook amount mismatch for ${payment.order_id}: expected ${order.amount.mul(100)}, got ${payment.amount}`);
    ignored(res, "amount mismatch");
    return;
  }

  try {
    const result = await settleOrder(payment.order_id, payment.id);
    res.status(200).json({ success: true, message: result.replayed ? "Already settled" : "Wallet credited" });
  } catch (error) {
    console.error("Webhook settle failed:", error);
    // 500 makes Razorpay retry later
    res.status(500).json({ success: false, message: "Could not process webhook" });
  }
}
