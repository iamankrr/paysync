import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { razorpay } from "../../config/razorpay";
import { ApiError } from "../../utils/ApiError";
import { findRecipient } from "../wallet/transfer.service";
import { transferInTx } from "../wallet/transfer.core";
import { recordCardUsed } from "./usedCards";
import { CreateSendOrderInput, VerifyPaymentInput } from "./payments.schema";

export interface OrderResult {
  orderId: string;
  amount: number; // in paise, as Razorpay checkout expects
  currency: "INR";
  keyId: string;
  recipientName?: string; // only for "pay and send" orders
}

export interface SettleResult {
  status: "PAID";
  amount: Prisma.Decimal;
  balance: Prisma.Decimal;
  transactionId: string;
  replayed: boolean;
  sent: { transactionId: string; recipientName: string } | null; // set when this was a "pay and send" order
}

// Razorpay signs "<order_id>|<payment_id>" with our key secret. Anyone without the secret cannot fake this.
export function isValidCheckoutSignature(orderId: string, paymentId: string, signature: string): boolean {
  const expected = crypto
    .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function assertNotTooManyOpenOrders(userId: string): Promise<void> {
  const recentOpen = await prisma.paymentOrder.count({
    where: { userId, status: "CREATED", createdAt: { gt: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (recentOpen >= 10) {
    throw new ApiError(429, "Too many unpaid payment attempts. Please try again in a while.");
  }
}

async function createGatewayOrder(userId: string, paise: number, purpose: "TOPUP" | "SEND"): Promise<string> {
  try {
    const order = await razorpay.orders.create({
      amount: paise,
      currency: "INR",
      receipt: `ps_${crypto.randomBytes(8).toString("hex")}`,
      notes: { userId, purpose },
    });
    return order.id;
  } catch {
    throw new ApiError(502, "Payment gateway is unavailable. Please try again.");
  }
}

export async function createOrder(userId: string, amount: number): Promise<OrderResult> {
  const decimalAmount = new Prisma.Decimal(amount.toFixed(2));
  const paise = Math.round(amount * 100);

  await assertNotTooManyOpenOrders(userId);
  const gatewayOrderId = await createGatewayOrder(userId, paise, "TOPUP");

  await prisma.paymentOrder.create({
    data: { userId, amount: decimalAmount, razorpayOrderId: gatewayOrderId },
  });

  return { orderId: gatewayOrderId, amount: paise, currency: "INR", keyId: env.RAZORPAY_KEY_ID };
}

// "Pay with card / UPI and send": the user pays the exact amount at checkout, and once the payment is
// verified (by the browser OR by the webhook) the same database transaction credits and forwards the money.
export async function createSendOrder(userId: string, input: CreateSendOrderInput): Promise<OrderResult> {
  const recipient = await findRecipient(input.to);
  if (!recipient || !recipient.wallet) throw new ApiError(404, "Person not found");
  if (recipient.id === userId) throw new ApiError(400, "You cannot send money to yourself");
  if (recipient.status !== "ACTIVE") throw new ApiError(422, "That account is not active");

  const decimalAmount = new Prisma.Decimal(input.amount.toFixed(2));
  const paise = Math.round(input.amount * 100);

  await assertNotTooManyOpenOrders(userId);
  const gatewayOrderId = await createGatewayOrder(userId, paise, "SEND");

  await prisma.paymentOrder.create({
    data: {
      userId,
      amount: decimalAmount,
      razorpayOrderId: gatewayOrderId,
      purpose: "SEND",
      recipientId: recipient.id,
      sendNote: input.note || null,
    },
  });

  return {
    orderId: gatewayOrderId,
    amount: paise,
    currency: "INR",
    keyId: env.RAZORPAY_KEY_ID,
    recipientName: recipient.name,
  };
}

// Credits the wallet exactly once per order. Used by checkout verification now and by the webhook next.
export async function settleOrder(razorpayOrderId: string, razorpayPaymentId: string): Promise<SettleResult> {
  const found = await prisma.paymentOrder.findUnique({ where: { razorpayOrderId } });
  if (!found) throw new ApiError(404, "Order not found");

  // For "pay and send" orders we need the receiver's wallet locked together with the others (one fixed order, no deadlocks)
  const recipient =
    found.purpose === "SEND" && found.recipientId
      ? await prisma.user.findUnique({
          where: { id: found.recipientId },
          select: { name: true, status: true, wallet: { select: { id: true } } },
        })
      : null;
  const recipientWalletId = recipient?.status === "ACTIVE" ? (recipient.wallet?.id ?? null) : null;

  try {
    const settled = await prisma.$transaction(async (tx) => {
      // Lock this order row: two parallel calls (verify + webhook) cannot both credit
      await tx.$queryRaw`SELECT id FROM payment_orders WHERE id = ${found.id} FOR UPDATE`;
      const order = await tx.paymentOrder.findUniqueOrThrow({ where: { id: found.id } });

      const userWallet = await tx.wallet.findUnique({ where: { userId: order.userId } });
      const systemWallet = await tx.wallet.findFirst({ where: { type: "SYSTEM" } });
      if (!userWallet || !systemWallet) throw new ApiError(500, "Wallet setup incomplete");

      if (order.status === "PAID" && order.transactionId) {
        return {
          status: "PAID" as const,
          amount: order.amount,
          balance: userWallet.balance,
          transactionId: order.transactionId,
          replayed: true,
          sent:
            order.sendTransactionId && recipient
              ? { transactionId: order.sendTransactionId, recipientName: recipient.name }
              : null,
        };
      }

      await tx.$queryRaw`
        SELECT id FROM wallets
        WHERE id IN (${Prisma.join(recipientWalletId ? [userWallet.id, systemWallet.id, recipientWalletId] : [userWallet.id, systemWallet.id])})
        ORDER BY id
        FOR UPDATE`;

      const txn = await tx.transaction.create({
        data: {
          type: "TOPUP",
          status: "COMPLETED",
          amount: order.amount,
          senderWalletId: systemWallet.id,
          receiverWalletId: userWallet.id,
          initiatedById: order.userId,
          note: order.purpose === "SEND" ? "Card/UPI payment for transfer (Razorpay test mode)" : "Razorpay top-up (test mode)",
          idempotencyKey: `rzp:${order.id}`,
        },
        select: { id: true },
      });

      const updatedSystem = await tx.wallet.update({
        where: { id: systemWallet.id },
        data: { balance: { decrement: order.amount } },
      });
      const updatedUser = await tx.wallet.update({
        where: { id: userWallet.id },
        data: { balance: { increment: order.amount } },
      });

      await tx.ledgerEntry.createMany({
        data: [
          {
            transactionId: txn.id,
            walletId: systemWallet.id,
            type: "DEBIT",
            amount: order.amount,
            balanceAfter: updatedSystem.balance,
          },
          {
            transactionId: txn.id,
            walletId: userWallet.id,
            type: "CREDIT",
            amount: order.amount,
            balanceAfter: updatedUser.balance,
          },
        ],
      });

      // Forward the money to the receiver inside the SAME transaction. If the receiver account got
      // suspended meanwhile, the payment simply stays in the payer's wallet (nothing is lost).
      let balanceAfter = updatedUser.balance;
      let sent: SettleResult["sent"] = null;
      if (order.purpose === "SEND" && recipient && recipientWalletId) {
        const moved = await transferInTx(tx, {
          senderWalletId: userWallet.id,
          receiverWalletId: recipientWalletId,
          initiatedById: order.userId,
          amount: order.amount,
          note: order.sendNote ?? undefined,
          idempotencyKey: `rzp-send:${order.id}`,
        });
        balanceAfter = moved.balanceAfter;
        sent = { transactionId: moved.transaction.id, recipientName: recipient.name };
      }

      await tx.paymentOrder.update({
        where: { id: order.id },
        data: { status: "PAID", razorpayPaymentId, transactionId: txn.id, sendTransactionId: sent?.transactionId ?? null },
      });

      return {
        status: "PAID" as const,
        amount: order.amount,
        balance: balanceAfter,
        transactionId: txn.id,
        replayed: false,
        sent,
      };
    });
    if (!settled.replayed) void recordCardUsed(found.userId, razorpayPaymentId);
    return settled;
  } catch (error) {
    // Same payment id already used on another order
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError(409, "This payment was already processed");
    }
    throw error;
  }
}

export async function verifyPayment(userId: string, input: VerifyPaymentInput): Promise<SettleResult> {
  const order = await prisma.paymentOrder.findUnique({ where: { razorpayOrderId: input.razorpayOrderId } });
  // Someone else's order looks exactly like a missing one
  if (!order || order.userId !== userId) throw new ApiError(404, "Order not found");

  if (!isValidCheckoutSignature(input.razorpayOrderId, input.razorpayPaymentId, input.razorpaySignature)) {
    throw new ApiError(400, "Payment verification failed");
  }
  return settleOrder(input.razorpayOrderId, input.razorpayPaymentId);
}
