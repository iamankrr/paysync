import { Prisma, type Subscription } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { addCycle, classifyDue, diffDays, monthlyCost, todayIst, yearlyCost } from "./subscription.dates";
import type { CreateSubscriptionInput, PayInput, UpdateSubscriptionInput } from "./subscription.schema";

type Db = Prisma.TransactionClient;

const ymdOf = (d: Date): string => d.toISOString().slice(0, 10);
const toDate = (ymd: string): Date => new Date(`${ymd}T00:00:00.000Z`);

function assertDateInRange(ymd: string, today: string): void {
  const diff = diffDays(today, ymd);
  if (diff < -365) {
    throw new ApiError(400, "Next payment date cannot be more than a year in the past");
  }
  if (diff > 730) {
    throw new ApiError(400, "Next payment date cannot be more than 2 years ahead");
  }
}

// Do requests ek saath aayein (double-click) to ek hi jeete
async function lockSubscription(tx: Db, id: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM subscriptions WHERE id = ${id} FOR UPDATE`;
}

function shape(s: Subscription, today: string) {
  const next = ymdOf(s.nextPaymentDate);
  const due = s.status === "ACTIVE" ? classifyDue(next, today) : null;
  return {
    id: s.id,
    name: s.name,
    amount: s.amount,
    billingCycle: s.billingCycle,
    nextPaymentDate: next,
    status: s.status,
    cancelledAt: s.cancelledAt,
    monthlyCost: monthlyCost(s.amount, s.billingCycle).toFixed(2),
    yearlyCost: yearlyCost(s.amount, s.billingCycle).toFixed(2),
    daysUntilDue: due ? due.days : null,
    dueStatus: due ? due.status : null,
    createdAt: s.createdAt,
  };
}

export async function listSubscriptions(userId: string) {
  const today = todayIst();
  const rows = await prisma.subscription.findMany({ where: { userId } });

  const items = rows
    .map((r) => shape(r, today))
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === "ACTIVE" ? -1 : 1;
      if (a.status === "ACTIVE") {
        return a.nextPaymentDate.localeCompare(b.nextPaymentDate) || a.name.localeCompare(b.name);
      }
      return (b.cancelledAt?.getTime() ?? 0) - (a.cancelledAt?.getTime() ?? 0);
    });

  let monthly = new Prisma.Decimal(0);
  let yearly = new Prisma.Decimal(0);
  let activeCount = 0;
  for (const r of rows) {
    if (r.status !== "ACTIVE") continue;
    activeCount += 1;
    monthly = monthly.add(monthlyCost(r.amount, r.billingCycle));
    yearly = yearly.add(yearlyCost(r.amount, r.billingCycle));
  }

  return {
    today,
    summary: {
      activeCount,
      monthlyCost: monthly.toFixed(2),
      yearlyCost: yearly.toFixed(2),
      dueSoonCount: items.filter((i) => i.dueStatus === "DUE_SOON").length,
      overdueCount: items.filter((i) => i.dueStatus === "OVERDUE").length,
    },
    items,
  };
}

export async function createSubscription(userId: string, input: CreateSubscriptionInput) {
  const today = todayIst();
  assertDateInRange(input.nextPaymentDate, today);

  const created = await prisma.subscription.create({
    data: {
      userId,
      name: input.name,
      amount: new Prisma.Decimal(input.amount.toFixed(2)),
      billingCycle: input.billingCycle,
      nextPaymentDate: toDate(input.nextPaymentDate),
      anchorDay: Number(input.nextPaymentDate.slice(8)),
    },
  });
  return shape(created, today);
}

export async function updateSubscription(userId: string, id: string, input: UpdateSubscriptionInput) {
  const today = todayIst();

  return prisma.$transaction(async (tx) => {
    await lockSubscription(tx, id);
    const sub = await tx.subscription.findFirst({ where: { id, userId } });
    if (!sub) {
      throw new ApiError(404, "Subscription not found");
    }
    if (sub.status !== "ACTIVE") {
      throw new ApiError(422, "Cancelled subscriptions cannot be edited");
    }

    const data: Prisma.SubscriptionUpdateInput = {};
    if (input.name !== undefined) data.name = input.name;
    if (input.amount !== undefined) data.amount = new Prisma.Decimal(input.amount.toFixed(2));
    if (input.billingCycle !== undefined) data.billingCycle = input.billingCycle;
    if (input.nextPaymentDate !== undefined) {
      assertDateInRange(input.nextPaymentDate, today);
      data.nextPaymentDate = toDate(input.nextPaymentDate);
      data.anchorDay = Number(input.nextPaymentDate.slice(8));
    }

    const updated = await tx.subscription.update({ where: { id }, data });
    return shape(updated, today);
  });
}

// Ek baar = ek billing period. dueDate mismatch ho to 409 (double-click ya purani screen)
export async function payInstallment(userId: string, id: string, input: PayInput) {
  const today = todayIst();

  return prisma.$transaction(async (tx) => {
    await lockSubscription(tx, id);
    const sub = await tx.subscription.findFirst({ where: { id, userId } });
    if (!sub) {
      throw new ApiError(404, "Subscription not found");
    }
    if (sub.status !== "ACTIVE") {
      throw new ApiError(422, "Cancelled subscriptions cannot be paid");
    }

    const current = ymdOf(sub.nextPaymentDate);
    if (current !== input.dueDate) {
      throw new ApiError(409, "This payment was already recorded or the due date changed. Refresh and try again.");
    }

    // Expense record: budget aur analytics mein apne aap judega
    const expense = await tx.expense.create({
      data: {
        userId,
        type: "EXPENSE",
        category: "SUBSCRIPTIONS",
        amount: sub.amount,
        description: `${sub.name} subscription`,
        paymentMethod: input.paymentMethod ?? "UPI",
      },
      select: { id: true },
    });

    const payment = await tx.subscriptionPayment.create({
      data: { subscriptionId: id, expenseId: expense.id, amount: sub.amount, dueDate: toDate(current) },
      select: { id: true, amount: true, dueDate: true, paidAt: true },
    });

    const updated = await tx.subscription.update({
      where: { id },
      data: { nextPaymentDate: toDate(addCycle(current, sub.billingCycle, sub.anchorDay)) },
    });

    return {
      payment: { id: payment.id, amount: payment.amount, dueDate: ymdOf(payment.dueDate), paidAt: payment.paidAt },
      subscription: shape(updated, today),
    };
  });
}

export async function cancelSubscription(userId: string, id: string) {
  const today = todayIst();

  return prisma.$transaction(async (tx) => {
    await lockSubscription(tx, id);
    const sub = await tx.subscription.findFirst({ where: { id, userId } });
    if (!sub) {
      throw new ApiError(404, "Subscription not found");
    }
    if (sub.status === "CANCELLED") {
      throw new ApiError(409, "This subscription is already cancelled");
    }

    const updated = await tx.subscription.update({
      where: { id },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });
    return shape(updated, today);
  });
}

export async function getHistory(userId: string, id: string) {
  const sub = await prisma.subscription.findFirst({ where: { id, userId }, select: { id: true } });
  if (!sub) {
    throw new ApiError(404, "Subscription not found");
  }

  const rows = await prisma.subscriptionPayment.findMany({
    where: { subscriptionId: id },
    orderBy: [{ paidAt: "desc" }, { id: "desc" }],
    take: 24,
    select: { id: true, amount: true, dueDate: true, paidAt: true },
  });
  return { items: rows.map((r) => ({ id: r.id, amount: r.amount, dueDate: ymdOf(r.dueDate), paidAt: r.paidAt })) };
}
