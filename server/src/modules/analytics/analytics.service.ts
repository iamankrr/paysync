import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { currentIstMonth, istMonthRange } from "../../utils/istDate";
import { addMonths, daysInMonth } from "../../utils/months";
import { getBudgetStatus } from "../budgets/budget.service";
import { getSummary } from "../expenses/expense.service";
import { buildInsights } from "./insights";

interface SeriesRow {
  bucket: string;
  type: string;
  total: Prisma.Decimal;
}

const ZERO = () => new Prisma.Decimal(0);

// Din IST (UTC+5:30) se kategorize hota hai. "date" column UTC mein stored hai
export async function getDailySeries(userId: string, month?: string) {
  const ym = month ?? currentIstMonth();
  const { start, end } = istMonthRange(ym);

  const rows = await prisma.$queryRaw<SeriesRow[]>`
    SELECT to_char(("date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD') AS bucket,
           "type"::text AS type,
           SUM("amount") AS total
    FROM "expenses"
    WHERE "userId" = ${userId}
      AND "date" >= ${start.toISOString()}::timestamp
      AND "date" < ${end.toISOString()}::timestamp
    GROUP BY 1, 2`;

  const income = new Map<string, Prisma.Decimal>();
  const expense = new Map<string, Prisma.Decimal>();
  for (const r of rows) {
    (r.type === "INCOME" ? income : expense).set(r.bucket, new Prisma.Decimal(String(r.total)));
  }

  let totalIncome = ZERO();
  let totalExpense = ZERO();
  const days = Array.from({ length: daysInMonth(ym) }, (_, i) => {
    const date = `${ym}-${String(i + 1).padStart(2, "0")}`;
    const inc = income.get(date) ?? ZERO();
    const exp = expense.get(date) ?? ZERO();
    totalIncome = totalIncome.add(inc);
    totalExpense = totalExpense.add(exp);
    return { date, income: inc.toFixed(2), expense: exp.toFixed(2) };
  });

  return {
    month: ym,
    days,
    totals: { income: totalIncome.toFixed(2), expense: totalExpense.toFixed(2) },
  };
}

export async function getMonthlySeries(userId: string, months: number) {
  const current = currentIstMonth();
  const list = Array.from({ length: months }, (_, i) => addMonths(current, i - (months - 1)));
  const { start } = istMonthRange(list[0]);
  const { end } = istMonthRange(current);

  const rows = await prisma.$queryRaw<SeriesRow[]>`
    SELECT to_char(("date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM') AS bucket,
           "type"::text AS type,
           SUM("amount") AS total
    FROM "expenses"
    WHERE "userId" = ${userId}
      AND "date" >= ${start.toISOString()}::timestamp
      AND "date" < ${end.toISOString()}::timestamp
    GROUP BY 1, 2`;

  const income = new Map<string, Prisma.Decimal>();
  const expense = new Map<string, Prisma.Decimal>();
  for (const r of rows) {
    (r.type === "INCOME" ? income : expense).set(r.bucket, new Prisma.Decimal(String(r.total)));
  }

  return {
    months: list.map((month) => {
      const inc = income.get(month) ?? ZERO();
      const exp = expense.get(month) ?? ZERO();
      return { month, income: inc.toFixed(2), expense: exp.toFixed(2), net: inc.sub(exp).toFixed(2) };
    }),
  };
}

export async function getInsights(userId: string, month?: string) {
  const ym = month ?? currentIstMonth();
  const [cur, prev, budgets] = await Promise.all([
    getSummary(userId, ym),
    getSummary(userId, addMonths(ym, -1)),
    getBudgetStatus(userId, ym),
  ]);

  const prevCategories: Record<string, number> = {};
  for (const c of prev.expenseByCategory) {
    prevCategories[c.category] = c.total.toNumber();
  }

  const insights = buildInsights({
    income: cur.income.toNumber(),
    expense: cur.expense.toNumber(),
    prevExpense: prev.expense.toNumber(),
    categories: cur.expenseByCategory.map((c) => ({
      category: c.category,
      total: c.total.toNumber(),
      percent: c.percent,
    })),
    prevCategories,
    budgetAlerts: budgets.alerts,
  });

  return { month: ym, generatedBy: "rules" as const, insights };
}
