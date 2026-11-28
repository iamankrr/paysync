import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";

export const MAX_PIN_FAILS = 5;
export const PIN_LOCK_MS = 15 * 60 * 1000;
export const DEFAULT_DAILY_LIMIT = 50000;
export const MIN_DAILY_LIMIT = 1000;
export const MAX_DAILY_LIMIT = 100000;

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

// India ke din ki shuruaat (00:00 IST) UTC Date ke roop mein
export function startOfIstDay(now: Date = new Date()): Date {
  const shifted = now.getTime() + IST_OFFSET_MS;
  const dayStart = shifted - (shifted % (24 * 60 * 60 * 1000));
  return new Date(dayStart - IST_OFFSET_MS);
}

function limitOf(value: Prisma.Decimal | null): number {
  return value ? Number(value) : DEFAULT_DAILY_LIMIT;
}

export async function getSentToday(
  db: Prisma.TransactionClient | typeof prisma,
  userId: string,
): Promise<Prisma.Decimal> {
  const agg = await db.transaction.aggregate({
    _sum: { amount: true },
    where: {
      type: "TRANSFER",
      status: "COMPLETED",
      initiatedById: userId,
      createdAt: { gte: startOfIstDay() },
    },
  });
  return agg._sum.amount ?? new Prisma.Decimal(0);
}

// Transaction ke andar bulao (sender wallet lock ke baad) -> race-free
export async function assertWithinDailyLimit(
  db: Prisma.TransactionClient | typeof prisma,
  userId: string,
  amount: Prisma.Decimal,
): Promise<void> {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { dailyLimit: true },
  });
  const limit = limitOf(user.dailyLimit);
  const used = await getSentToday(db, userId);
  if (used.plus(amount).greaterThan(limit)) {
    const left = Math.max(0, limit - Number(used));
    throw new ApiError(
      422,
      `Daily send limit of ₹${limit.toLocaleString("en-IN")} exceeded. You can still send ₹${left.toLocaleString("en-IN")} today.`,
    );
  }
}

async function checkPassword(userId: string, password: string): Promise<void> {
  const u = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { passwordHash: true },
  });
  if (!(await bcrypt.compare(password, u.passwordHash))) {
    throw new ApiError(401, "Incorrect password");
  }
}

// PIN set hai to sahi hona zaroori; set nahi hai to pass
export async function assertPin(userId: string, pin: string | undefined): Promise<void> {
  const u = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { pinHash: true, pinFailedAttempts: true, pinLockedUntil: true },
  });
  if (!u.pinHash) return;

  if (u.pinLockedUntil && u.pinLockedUntil > new Date()) {
    const mins = Math.ceil((u.pinLockedUntil.getTime() - Date.now()) / 60000);
    throw new ApiError(429, `Too many wrong PIN attempts. Try again in ${mins} minute(s).`);
  }
  if (!pin) throw new ApiError(403, "Payment PIN required");

  if (await bcrypt.compare(pin, u.pinHash)) {
    if (u.pinFailedAttempts > 0 || u.pinLockedUntil) {
      await prisma.user.update({
        where: { id: userId },
        data: { pinFailedAttempts: 0, pinLockedUntil: null },
      });
    }
    return;
  }

  const fails = (u.pinLockedUntil ? 0 : u.pinFailedAttempts) + 1;
  const lock = fails >= MAX_PIN_FAILS;
  await prisma.user.update({
    where: { id: userId },
    data: {
      pinFailedAttempts: lock ? 0 : fails,
      pinLockedUntil: lock ? new Date(Date.now() + PIN_LOCK_MS) : null,
    },
  });
  if (lock) throw new ApiError(429, "Too many wrong PIN attempts. PIN locked for 15 minutes.");
  throw new ApiError(403, `Incorrect PIN. ${MAX_PIN_FAILS - fails} attempt(s) left.`);
}

export async function setPin(userId: string, pin: string, password: string): Promise<void> {
  await checkPassword(userId, password);
  await prisma.user.update({
    where: { id: userId },
    data: { pinHash: await bcrypt.hash(pin, 10), pinFailedAttempts: 0, pinLockedUntil: null },
  });
}

export async function removePin(userId: string, password: string): Promise<void> {
  await checkPassword(userId, password);
  await prisma.user.update({
    where: { id: userId },
    data: { pinHash: null, pinFailedAttempts: 0, pinLockedUntil: null },
  });
}

export async function setDailyLimit(userId: string, limit: number, password: string): Promise<void> {
  await checkPassword(userId, password);
  await prisma.user.update({
    where: { id: userId },
    data: { dailyLimit: new Prisma.Decimal(limit.toFixed(2)) },
  });
}

export async function getPinStatus(userId: string) {
  const u = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { pinHash: true, pinLockedUntil: true, dailyLimit: true },
  });
  const limit = limitOf(u.dailyLimit);
  const used = Number(await getSentToday(prisma, userId));
  return {
    hasPin: Boolean(u.pinHash),
    lockedUntil: u.pinLockedUntil && u.pinLockedUntil > new Date() ? u.pinLockedUntil : null,
    dailyLimit: limit,
    sentToday: used,
    remainingToday: Math.max(0, limit - used),
    minLimit: MIN_DAILY_LIMIT,
    maxLimit: MAX_DAILY_LIMIT,
  };
}
