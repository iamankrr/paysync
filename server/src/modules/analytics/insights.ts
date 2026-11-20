import { categoryLabel, formatInr } from "../../utils/money";

export type InsightType = "success" | "info" | "warning";

export interface Insight {
  id: string;
  type: InsightType;
  title: string;
  message: string;
}

export interface CategoryTotal {
  category: string;
  total: number;
  percent: number;
}

export interface InsightInput {
  income: number;
  expense: number;
  prevExpense: number;
  categories: CategoryTotal[];
  prevCategories: Record<string, number>;
  budgetAlerts: { category: string; label: string; status: "WARNING" | "EXCEEDED"; message: string }[];
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const RANK: Record<InsightType, number> = { warning: 0, info: 1, success: 2 };

// Rule-based insights. Ye AI nahi hai, seedhe rules hain
export function buildInsights(input: InsightInput): Insight[] {
  const { income, expense, prevExpense, categories, prevCategories, budgetAlerts } = input;

  if (income === 0 && expense === 0) {
    return [
      {
        id: "no-data",
        type: "info",
        title: "Nothing to analyse yet",
        message: "Add your income and expenses for this month to see savings insights.",
      },
    ];
  }

  const out: Insight[] = [];

  if (income > 0) {
    const net = income - expense;
    const rate = r1((net / income) * 100);
    if (net < 0) {
      out.push({
        id: "savings",
        type: "warning",
        title: "Spending more than you earn",
        message: `Your expenses are ${formatInr(-net)} more than your income this month.`,
      });
    } else if (rate >= 20) {
      out.push({
        id: "savings",
        type: "success",
        title: "Healthy savings rate",
        message: `You saved ${rate}% of your income this month (${formatInr(net)}).`,
      });
    } else {
      out.push({
        id: "savings",
        type: "info",
        title: "Room to save more",
        message: `You saved ${rate}% of your income this month. A common target is 20%.`,
      });
    }
  } else {
    out.push({
      id: "savings",
      type: "info",
      title: "No income recorded",
      message: "Add your income to see your savings rate.",
    });
  }

  const top = categories[0];
  if (top && top.percent >= 40) {
    out.push({
      id: "top-category",
      type: "info",
      title: `${categoryLabel(top.category)} is your biggest expense`,
      message: `${categoryLabel(top.category)} is ${top.percent}% of your spending (${formatInr(top.total)}).`,
    });
  }

  if (prevExpense > 0 && expense > 0) {
    const change = r1(((expense - prevExpense) / prevExpense) * 100);
    if (change >= 20) {
      out.push({
        id: "spending-change",
        type: "warning",
        title: `Spending is up ${change}% vs last month`,
        message: `You spent ${formatInr(expense)} compared with ${formatInr(prevExpense)} last month.`,
      });
    } else if (change <= -10) {
      out.push({
        id: "spending-change",
        type: "success",
        title: `Spending is down ${r1(-change)}% vs last month`,
        message: `You spent ${formatInr(expense)} compared with ${formatInr(prevExpense)} last month.`,
      });
    }
  }

  let jump: { category: string; prev: number; total: number; increase: number; percent: number } | null = null;
  for (const c of categories) {
    const prev = prevCategories[c.category] ?? 0;
    if (prev <= 0) continue;
    const increase = c.total - prev;
    const percent = (increase / prev) * 100;
    if (increase >= 500 && percent >= 30 && (!jump || increase > jump.increase)) {
      jump = { category: c.category, prev, total: c.total, increase, percent };
    }
  }
  if (jump) {
    out.push({
      id: "category-jump",
      type: "warning",
      title: `${categoryLabel(jump.category)} spending jumped`,
      message: `${categoryLabel(jump.category)} went from ${formatInr(jump.prev)} to ${formatInr(jump.total)} (+${r1(jump.percent)}%).`,
    });
  }

  const subs = categories.find((c) => c.category === "SUBSCRIPTIONS");
  if (subs && subs.total > 0) {
    out.push({
      id: "subscriptions",
      type: "info",
      title: "Recurring subscriptions",
      message: `Subscriptions cost ${formatInr(subs.total)} this month, about ${formatInr(subs.total * 12)} a year.`,
    });
  }

  for (const a of budgetAlerts) {
    out.push({
      id: `budget-${a.category}`,
      type: a.status === "EXCEEDED" ? "warning" : "info",
      title: a.status === "EXCEEDED" ? `${a.label} budget exceeded` : `${a.label} budget almost used`,
      message: a.message,
    });
  }

  return out.sort((a, b) => RANK[a.type] - RANK[b.type]).slice(0, 10);
}
