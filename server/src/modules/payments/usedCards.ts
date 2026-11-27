import { Request, Response } from "express";
import { prisma } from "../../config/prisma";
import { razorpay } from "../../config/razorpay";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";

interface RzpCard {
  last4?: string;
  network?: string;
  type?: string;
  issuer?: string | null;
}
interface RzpPayment {
  method?: string;
  card?: RzpCard | null;
}

// After a successful payment, remember ONLY brand + last 4 digits for display ("Visa ••4242").
// Full card number / CVV never reach our server: they are typed inside Razorpay's own window.
// Best effort: any failure here is logged and must never affect the payment itself.
export async function recordCardUsed(userId: string, paymentId: string): Promise<void> {
  try {
    const payments = razorpay.payments as unknown as {
      fetch: (id: string, params?: Record<string, string>) => Promise<RzpPayment>;
    };
    const p = await payments.fetch(paymentId, { "expand[]": "card" });
    const last4 = p.card?.last4;
    if (p.method !== "card" || !last4 || !/^\d{4}$/.test(last4)) return;

    const network = (p.card?.network ?? "Card").slice(0, 30);
    const cardType = p.card?.type ? p.card.type.slice(0, 20) : null;
    const issuer = p.card?.issuer ? p.card.issuer.slice(0, 40) : null;
    await prisma.usedCard.upsert({
      where: { userId_network_last4: { userId, network, last4 } },
      create: { userId, network, last4, cardType, issuer },
      update: { useCount: { increment: 1 }, lastUsedAt: new Date(), cardType, issuer },
    });
  } catch (err) {
    console.warn("recordCardUsed skipped:", err instanceof Error ? err.message : err);
  }
}

function requireUserId(req: Request): string {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user.id;
}

export const listUsedCards = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const cards = await prisma.usedCard.findMany({
    where: { userId: requireUserId(req) },
    orderBy: { lastUsedAt: "desc" },
    take: 10,
    select: { id: true, network: true, last4: true, cardType: true, issuer: true, useCount: true, lastUsedAt: true },
  });
  res.status(200).json({ success: true, data: { cards } });
});

export const removeUsedCard = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { count } = await prisma.usedCard.deleteMany({
    where: { id: String(req.params.id), userId: requireUserId(req) },
  });
  if (count === 0) throw new ApiError(404, "Card not found");
  res.status(200).json({ success: true, message: "Card removed" });
});
