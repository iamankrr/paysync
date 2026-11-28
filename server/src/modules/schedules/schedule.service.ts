import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { findRecipient } from "../wallet/transfer.service";
import { CreateScheduleInput } from "./schedule.schema";
import { advancePastNow, istParts } from "./schedule.time";

const MAX_OPEN_SCHEDULES = 20;

const select = {
  id: true,
  amount: true,
  note: true,
  frequency: true,
  nextRunAt: true,
  status: true,
  runCount: true,
  failCount: true,
  lastRunAt: true,
  lastError: true,
  createdAt: true,
  recipient: { select: { name: true, email: true } },
} satisfies Prisma.ScheduledPaymentSelect;

export async function createSchedule(userId: string, input: CreateScheduleInput) {
  const recipient = await findRecipient(input.to);
  if (!recipient || !recipient.wallet) throw new ApiError(404, "Recipient not found");
  if (recipient.id === userId) throw new ApiError(400, "You cannot schedule a payment to yourself");
  if (recipient.status !== "ACTIVE") throw new ApiError(422, "Recipient account is not active");

  const startAt = new Date(input.startAt);
  const now = Date.now();
  if (startAt.getTime() < now + 60_000) throw new ApiError(400, "Start time must be at least 1 minute from now");
  if (startAt.getTime() > now + 366 * 86_400_000) throw new ApiError(400, "Start time can be at most 1 year ahead");

  const open = await prisma.scheduledPayment.count({
    where: { userId, status: { in: ["ACTIVE", "PAUSED"] } },
  });
  if (open >= MAX_OPEN_SCHEDULES) {
    throw new ApiError(422, `You can have at most ${MAX_OPEN_SCHEDULES} active scheduled payments`);
  }

  return prisma.scheduledPayment.create({
    data: {
      userId,
      recipientId: recipient.id,
      amount: new Prisma.Decimal(input.amount.toFixed(2)),
      note: input.note,
      frequency: input.frequency,
      nextRunAt: startAt,
      dayOfMonth: istParts(startAt).day,
    },
    select,
  });
}

export async function listSchedules(userId: string) {
  return prisma.scheduledPayment.findMany({
    where: { userId, status: { not: "CANCELLED" } },
    orderBy: [{ status: "asc" }, { nextRunAt: "asc" }],
    take: 50,
    select,
  });
}

export async function pauseSchedule(userId: string, id: string) {
  const r = await prisma.scheduledPayment.updateMany({
    where: { id, userId, status: "ACTIVE" },
    data: { status: "PAUSED" },
  });
  if (r.count === 0) throw new ApiError(404, "Active schedule not found");
}

export async function resumeSchedule(userId: string, id: string) {
  const s = await prisma.scheduledPayment.findFirst({ where: { id, userId, status: "PAUSED" } });
  if (!s) throw new ApiError(404, "Paused schedule not found");
  const now = new Date();
  let next = s.nextRunAt;
  if (next <= now) {
    // ONCE: 1 minute baad dobara koshish; repeat wali: agli future date
    next = advancePastNow(next, s.frequency, s.dayOfMonth, now) ?? new Date(now.getTime() + 60_000);
  }
  await prisma.scheduledPayment.update({
    where: { id },
    data: { status: "ACTIVE", failCount: 0, lastError: null, nextRunAt: next },
  });
}

export async function cancelSchedule(userId: string, id: string) {
  const r = await prisma.scheduledPayment.updateMany({
    where: { id, userId, status: { in: ["ACTIVE", "PAUSED"] } },
    data: { status: "CANCELLED" },
  });
  if (r.count === 0) throw new ApiError(404, "Schedule not found");
}
