import { z } from "zod";
import { MONTH_RE } from "../../utils/istDate";
import { EXPENSE_CATEGORIES } from "../expenses/expense.categories";

export const BUDGET_CATEGORIES = ["ALL", ...EXPENSE_CATEGORIES] as const;

export const setBudgetSchema = z.object({
  category: z.enum(BUDGET_CATEGORIES),
  limit: z
    .number()
    .min(1, "Budget must be at least ₹1")
    .max(10000000, "Budget cannot exceed ₹1,00,00,000")
    .multipleOf(0.01, "Amount can have at most 2 decimal places"),
});

export const budgetQuerySchema = z.object({
  month: z.string().regex(MONTH_RE, "month must be YYYY-MM").optional(),
});

export const idSchema = z.string().uuid("Invalid id");
