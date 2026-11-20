import { z } from "zod";
import { DATE_RE, MONTH_RE } from "../../utils/istDate";
import { ALL_CATEGORIES, PAYMENT_METHODS, categoryMatchesType } from "./expense.categories";

const amountField = z
  .number()
  .min(0.01, "Amount must be at least ₹0.01")
  .max(10000000, "Amount cannot exceed ₹1,00,00,000")
  .multipleOf(0.01, "Amount can have at most 2 decimal places");

const notInFarFuture = (d: Date) => d.getTime() <= Date.now() + 24 * 60 * 60 * 1000;

export const createExpenseSchema = z
  .object({
    type: z.enum(["INCOME", "EXPENSE"]),
    amount: amountField,
    category: z.enum(ALL_CATEGORIES).optional(),
    description: z.string().trim().max(100, "Description can be at most 100 characters").optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).optional(),
    date: z.coerce.date().refine(notInFarFuture, "Date cannot be in the future").optional(),
  })
  .refine((d) => !d.category || categoryMatchesType(d.type, d.category), {
    message: "Category does not match the type (income or expense)",
    path: ["category"],
  });

// type edit nahi hota. Galat type ho to delete karke dobara banao
export const updateExpenseSchema = z
  .object({
    amount: amountField.optional(),
    category: z.enum(ALL_CATEGORIES).optional(),
    description: z.string().trim().max(100).nullable().optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).optional(),
    date: z.coerce.date().refine(notInFarFuture, "Date cannot be in the future").optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: "Provide at least one field to update" });

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  type: z.enum(["INCOME", "EXPENSE"]).optional(),
  category: z.enum(ALL_CATEGORIES).optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  search: z.string().trim().max(100).optional(),
  from: z.string().regex(DATE_RE, "from must be YYYY-MM-DD").optional(),
  to: z.string().regex(DATE_RE, "to must be YYYY-MM-DD").optional(),
});

export const summaryQuerySchema = z.object({
  month: z.string().regex(MONTH_RE, "month must be YYYY-MM").optional(),
});

export const suggestQuerySchema = z.object({
  description: z.string().trim().min(1).max(100),
  type: z.enum(["INCOME", "EXPENSE"]).default("EXPENSE"),
});

export const idParamSchema = z.string().uuid("Invalid id");

export type CreateExpenseInput = z.output<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.output<typeof updateExpenseSchema>;
export type ListQuery = z.output<typeof listQuerySchema>;
