import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { currentIstMonth, istDayStart, istMonthRange, nextIstDayStart } from "../../utils/istDate";
import { categoryMatchesType, suggestCategory } from "./expense.categories";
import { CreateExpenseInput, ListQuery, UpdateExpenseInput } from "./expense.schema";

const expenseSelect = {
  id: true,
  type: true,
  category: true,
  amount: true,
  description: true,
  paymentMethod: true,
  date: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ExpenseSelect;

export async function createExpense(userId: string, input: CreateExpenseInput) {
  // Category nahi di to description se andaza lagate hain
  const category = input.category ?? suggestCategory(input.description, input.type);

  return prisma.expense.create({
    data: {
      userId,
      type: input.type,
      category,
      amount: new Prisma.Decimal(input.amount.toFixed(2)),
      description: input.description || undefined,
      paymentMethod: input.paymentMethod,
      date: input.date,
    },
    select: expenseSelect,
  });
}

export async function listExpenses(userId: string, query: ListQuery) {
  const where: Prisma.ExpenseWhereInput = {
    userId,
    ...(query.type ? { type: query.type } : {}),
    ...(query.category ? { category: query.category } : {}),
    ...(query.paymentMethod ? { paymentMethod: query.paymentMethod } : {}),
    ...(query.search ? { description: { contains: query.search, mode: "insensitive" } } : {}),
    ...(query.from || query.to
      ? {
          date: {
            ...(query.from ? { gte: istDayStart(query.from) } : {}),
            ...(query.to ? { lt: nextIstDayStart(query.to) } : {}),
          },
        }
      : {}),
  };

  const [total, items] = await Promise.all([
    prisma.expense.count({ where }),
    prisma.expense.findMany({
      where,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: expenseSelect,
    }),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function updateExpense(userId: string, id: string, input: UpdateExpenseInput) {
  // userId ke saath dhoondhte hain: doosre ka record milega hi nahi (404)
  const existing = await prisma.expense.findFirst({ where: { id, userId } });
  if (!existing) {
    throw new ApiError(404, "Record not found");
  }

  if (input.category && !categoryMatchesType(existing.type, input.category)) {
    throw new ApiError(400, "Category does not match the type (income or expense)");
  }

  const data: Prisma.ExpenseUpdateInput = {};
  if (input.amount !== undefined) data.amount = new Prisma.Decimal(input.amount.toFixed(2));
  if (input.category !== undefined) data.category = input.category;
  if (input.description !== undefined) data.description = input.description === null || input.description === "" ? null : input.description;
  if (input.paymentMethod !== undefined) data.paymentMethod = input.paymentMethod;
  if (input.date !== undefined) data.date = input.date;

  return prisma.expense.update({ where: { id }, data, select: expenseSelect });
}

export async function deleteExpense(userId: string, id: string): Promise<void> {
  const result = await prisma.expense.deleteMany({ where: { id, userId } });
  if (result.count === 0) {
    throw new ApiError(404, "Record not found");
  }
}

interface CategoryRow {
  category: string;
  total: Prisma.Decimal;
  count: number;
  percent: number;
}

export async function getSummary(userId: string, month?: string) {
  const ym = month ?? currentIstMonth();
  const { start, end } = istMonthRange(ym);

  const rows = await prisma.expense.groupBy({
    by: ["type", "category"],
    where: { userId, date: { gte: start, lt: end } },
    _sum: { amount: true },
    _count: { _all: true },
  });

  let income = new Prisma.Decimal(0);
  let expense = new Prisma.Decimal(0);
  const incomeRows: CategoryRow[] = [];
  const expenseRows: CategoryRow[] = [];

  for (const r of rows) {
    const total = r._sum.amount ?? new Prisma.Decimal(0);
    const row: CategoryRow = { category: r.category, total, count: r._count._all, percent: 0 };
    if (r.type === "INCOME") {
      income = income.add(total);
      incomeRows.push(row);
    } else {
      expense = expense.add(total);
      expenseRows.push(row);
    }
  }

  const withPercent = (list: CategoryRow[], grand: Prisma.Decimal) =>
    list
      .map((r) => ({
        ...r,
        percent: grand.isZero() ? 0 : Number(r.total.div(grand).mul(100).toFixed(1)),
      }))
      .sort((a, b) => b.total.comparedTo(a.total));

  return {
    month: ym,
    income,
    expense,
    net: income.sub(expense),
    expenseByCategory: withPercent(expenseRows, expense),
    incomeByCategory: withPercent(incomeRows, income),
  };
}
