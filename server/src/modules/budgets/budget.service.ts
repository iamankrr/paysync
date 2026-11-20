import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { currentIstMonth, istMonthRange } from "../../utils/istDate";
import { categoryLabel, formatInr } from "../../utils/money";
import { classify, type BudgetAlert } from "./budget.rules";

export async function setBudget(userId: string, category: string, limit: number) {
  const monthlyLimit = new Prisma.Decimal(limit.toFixed(2));

  for (let attempt = 0; ; attempt++) {
    try {
      const b = await prisma.budget.upsert({
        where: { userId_category: { userId, category } },
        create: { userId, category, monthlyLimit },
        update: { monthlyLimit },
        select: { id: true, category: true, monthlyLimit: true },
      });
      return { id: b.id, category: b.category, label: categoryLabel(b.category), limit: b.monthlyLimit };
    } catch (error) {
      // Do requests ek saath aayein to ek baar dobara try karte hain
      if (attempt === 0 && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        continue;
      }
      throw error;
    }
  }
}

export async function deleteBudget(userId: string, id: string): Promise<void> {
  const result = await prisma.budget.deleteMany({ where: { id, userId } });
  if (result.count === 0) {
    throw new ApiError(404, "Budget not found");
  }
}

export async function getBudgetStatus(userId: string, month?: string) {
  const ym = month ?? currentIstMonth();
  const { start, end } = istMonthRange(ym);

  const [budgets, rows] = await Promise.all([
    prisma.budget.findMany({ where: { userId }, select: { id: true, category: true, monthlyLimit: true } }),
    prisma.expense.groupBy({
      by: ["category"],
      where: { userId, type: "EXPENSE", date: { gte: start, lt: end } },
      _sum: { amount: true },
    }),
  ]);

  const spentBy = new Map<string, Prisma.Decimal>();
  let total = new Prisma.Decimal(0);
  for (const r of rows) {
    const s = r._sum.amount ?? new Prisma.Decimal(0);
    spentBy.set(r.category, s);
    total = total.add(s);
  }

  const items = budgets.map((b) => {
    const spent = b.category === "ALL" ? total : (spentBy.get(b.category) ?? new Prisma.Decimal(0));
    const { percent, status } = classify(spent, b.monthlyLimit);
    return {
      id: b.id,
      category: b.category,
      label: categoryLabel(b.category),
      limit: b.monthlyLimit,
      spent,
      remaining: b.monthlyLimit.sub(spent),
      percent,
      status,
    };
  });

  items.sort((a, b) => (a.category === "ALL" ? -1 : b.category === "ALL" ? 1 : b.percent - a.percent));

  const alerts: BudgetAlert[] = [];
  for (const i of items) {
    if (i.status === "OK") continue;
    alerts.push({
      category: i.category,
      label: i.label,
      status: i.status,
      message:
        i.status === "EXCEEDED"
          ? `${i.label} budget exceeded by ${formatInr(i.spent.sub(i.limit).toNumber())}`
          : `${i.label} budget is ${i.percent}% used (${formatInr(i.spent.toNumber())} of ${formatInr(i.limit.toNumber())})`,
    });
  }

  return { month: ym, budgets: items, alerts };
}
