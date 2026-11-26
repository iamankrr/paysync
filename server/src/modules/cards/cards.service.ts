import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";

export interface CardView {
  id: string;
  holderName: string;
  maskedNumber: string;
  last4: string;
  expiry: string; // MM/YY
  status: "ACTIVE" | "FROZEN";
  physicalRequested: boolean;
}

export interface CardSecrets {
  number: string; // "9100 1234 5678 9012"
  cvv: string;
  expiry: string;
}

const PREFIX = "9100"; // not a real card network prefix: this is a demo card
const MAX_REVEAL_FAILS = 5;
const REVEAL_WINDOW_MS = 10 * 60 * 1000;
const fails = new Map<string, { count: number; resetAt: number }>();

// Card number and CVV are never stored. They are derived from the card id with a server secret.
function derive(cardId: string, label: string): string {
  const hex = crypto.createHmac("sha256", env.CARD_SECRET).update(`${label}:${cardId}`).digest("hex");
  return BigInt("0x" + hex).toString().padStart(30, "0");
}

function luhnCheckDigit(body: string): string {
  let sum = 0;
  for (let i = 0; i < body.length; i++) {
    let d = Number(body[body.length - 1 - i]);
    if (i % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return String((10 - (sum % 10)) % 10);
}

export function cardNumberFor(cardId: string): string {
  const body = PREFIX + derive(cardId, "pan").slice(0, 11);
  return body + luhnCheckDigit(body);
}

function cvvFor(cardId: string): string {
  return derive(cardId, "cvv").slice(0, 3);
}

const group = (n: string) => n.replace(/(\d{4})(?=\d)/g, "$1 ");
const mm = (m: number) => String(m).padStart(2, "0");

type CardRow = Prisma.VirtualCardGetPayload<object>;

function toView(card: CardRow): CardView {
  return {
    id: card.id,
    holderName: card.holderName,
    maskedNumber: `•••• •••• •••• ${card.last4}`,
    last4: card.last4,
    expiry: `${mm(card.expiryMonth)}/${String(card.expiryYear).slice(-2)}`,
    status: card.status,
    physicalRequested: card.physicalRequestedAt !== null,
  };
}

async function getOrCreate(userId: string): Promise<CardRow> {
  const existing = await prisma.virtualCard.findUnique({ where: { userId } });
  if (existing) return existing;

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
  if (!user) throw new ApiError(404, "User not found");

  const id = crypto.randomUUID();
  const now = new Date();
  try {
    return await prisma.virtualCard.create({
      data: {
        id,
        userId,
        holderName: user.name.toUpperCase().slice(0, 26),
        last4: cardNumberFor(id).slice(-4),
        expiryMonth: now.getMonth() + 1,
        expiryYear: now.getFullYear() + 5,
      },
    });
  } catch (error) {
    // Two first-time requests at once: the other one won, use its card
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const winner = await prisma.virtualCard.findUnique({ where: { userId } });
      if (winner) return winner;
    }
    throw error;
  }
}

export async function getMyCard(userId: string): Promise<CardView> {
  return toView(await getOrCreate(userId));
}

export async function setFrozen(userId: string, frozen: boolean): Promise<CardView> {
  const card = await getOrCreate(userId);
  const updated = await prisma.virtualCard.update({
    where: { id: card.id },
    data: { status: frozen ? "FROZEN" : "ACTIVE" },
  });
  return toView(updated);
}

export async function requestPhysical(userId: string): Promise<CardView> {
  const card = await getOrCreate(userId);
  if (card.physicalRequestedAt) throw new ApiError(409, "Physical card already requested");
  const updated = await prisma.virtualCard.update({
    where: { id: card.id },
    data: { physicalRequestedAt: new Date() },
  });
  return toView(updated);
}

export async function revealCard(userId: string, password: string): Promise<CardSecrets> {
  const now = Date.now();
  const entry = fails.get(userId);
  if (entry && entry.resetAt > now && entry.count >= MAX_REVEAL_FAILS) {
    throw new ApiError(429, "Too many wrong passwords. Try again in a few minutes.");
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user) throw new ApiError(404, "User not found");

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    const fresh = entry && entry.resetAt > now ? entry : { count: 0, resetAt: now + REVEAL_WINDOW_MS };
    fresh.count += 1;
    fails.set(userId, fresh);
    throw new ApiError(403, "Incorrect password");
  }
  fails.delete(userId);

  const card = await getOrCreate(userId);
  if (card.status === "FROZEN") throw new ApiError(403, "Card is frozen. Unfreeze it to view details.");

  return {
    number: group(cardNumberFor(card.id)),
    cvv: cvvFor(card.id),
    expiry: toView(card).expiry,
  };
}
