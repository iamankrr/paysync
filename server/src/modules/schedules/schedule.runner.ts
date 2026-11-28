import { ApiError } from "../../utils/ApiError";
import { prisma } from "../../config/prisma";
import { notifyUser, rupees } from "../notifications/notifications.service";
import { sendMoney } from "../wallet/transfer.service";
import { advancePastNow } from "./schedule.time";

const MAX_FAILS = 3;
const BATCH = 20;

/**
 * Due schedules chalata hai. Do-step: (1) claim: row lock (SKIP LOCKED) + agla run time set,
 * (2) paisa bhejna sendMoney se, idempotency key = schedule + occurrence, isliye double payment nahi hota
 * (do server ya do tick ek saath chalein tab bhi).
 */
export async function runDueSchedules(now: Date = new Date()): Promise<{ processed: number }> {
  const claimed = await prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM scheduled_payments
      WHERE status = 'ACTIVE' AND next_run_at <= (${now.toISOString()}::timestamptz AT TIME ZONE 'UTC')
      ORDER BY next_run_at
      LIMIT ${BATCH}
      FOR UPDATE SKIP LOCKED`;
    const out = [];
    for (const { id } of rows) {
      const s = await tx.scheduledPayment.findUniqueOrThrow({
        where: { id },
        include: { recipient: { select: { email: true, name: true } } },
      });
      const occurrence = s.nextRunAt;
      const next = advancePastNow(occurrence, s.frequency, s.dayOfMonth, now);
      await tx.scheduledPayment.update({
        where: { id },
        data: next ? { nextRunAt: next } : { status: "COMPLETED" },
      });
      out.push({ s, occurrence, once: next === null });
    }
    return out;
  });

  for (const { s, occurrence, once } of claimed) {
    try {
      await sendMoney(
        s.userId,
        { to: s.recipient.email, amount: Number(s.amount), note: s.note ? `Scheduled: ${s.note}` : "Scheduled payment" },
        `sched:${s.id}:${occurrence.getTime()}`,
      );
      await prisma.scheduledPayment.update({
        where: { id: s.id },
        data: { runCount: { increment: 1 }, failCount: 0, lastError: null, lastRunAt: now },
      });
      void notifyUser({
        userId: s.userId,
        type: "SCHEDULED_PAYMENT",
        title: "Scheduled payment sent",
        body: `${rupees(s.amount)} sent to ${s.recipient.name}`,
        link: "/scheduled",
      });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Unexpected error";
      const fails = s.failCount + 1;
      const pause = once || fails >= MAX_FAILS;
      await prisma.scheduledPayment.update({
        where: { id: s.id },
        data: {
          failCount: fails,
          lastError: message.slice(0, 200),
          lastRunAt: now,
          ...(pause ? { status: "PAUSED" as const } : {}),
          ...(once ? { nextRunAt: occurrence } : {}),
        },
      });
      void notifyUser({
        userId: s.userId,
        type: "SCHEDULED_PAYMENT",
        title: pause ? "Scheduled payment paused" : "Scheduled payment failed",
        body: `${rupees(s.amount)} to ${s.recipient.name} could not be sent: ${message}${pause ? " It is paused. Resume it from Scheduled payments." : ""}`,
        link: "/scheduled",
      });
    }
  }
  return { processed: claimed.length };
}

let timer: NodeJS.Timeout | undefined;

// Server jaga ho tab har minute check. Render free so jata hai, isliye /api/internal/run-schedules bhi hai
export function startScheduler(): void {
  if (timer || process.env.NODE_ENV === "test") return;
  timer = setInterval(() => {
    void runDueSchedules().catch((e) => console.error("scheduler failed:", e));
  }, 60_000);
  timer.unref();
}
