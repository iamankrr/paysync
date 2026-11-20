import { z } from "zod";

const amountField = z
  .number()
  .min(0.01, "Amount must be at least ₹0.01")
  .max(10000000, "Amount cannot exceed ₹1,00,00,000")
  .multipleOf(0.01, "Amount can have at most 2 decimal places");

const shareAmount = z
  .number()
  .min(0, "Share cannot be negative")
  .max(10000000, "Share cannot exceed ₹1,00,00,000")
  .multipleOf(0.01, "Amount can have at most 2 decimal places");

const userIdField = z.string().uuid("Invalid user id");
const notInFarFuture = (d: Date) => d.getTime() <= Date.now() + 24 * 60 * 60 * 1000;

export const idSchema = z.string().uuid("Invalid id");

export const createGroupSchema = z.object({
  name: z.string().trim().min(2, "Group name must be at least 2 characters").max(50, "Group name can be at most 50 characters"),
});

export const addMemberSchema = z.object({
  identifier: z.string().trim().min(3, "Enter an email or mobile number").max(100),
});

const baseExpense = {
  description: z.string().trim().min(1, "Description is required").max(100, "Description can be at most 100 characters"),
  amount: amountField,
  paidBy: z.array(z.object({ userId: userIdField, amount: amountField })).min(1).max(20).optional(),
  date: z.coerce.date().refine(notInFarFuture, "Date cannot be in the future").optional(),
};

export const createGroupExpenseSchema = z.discriminatedUnion("splitType", [
  z.object({
    ...baseExpense,
    splitType: z.literal("EQUAL"),
    participants: z.array(userIdField).min(1).max(50),
  }),
  z.object({
    ...baseExpense,
    splitType: z.literal("EXACT"),
    splits: z.array(z.object({ userId: userIdField, amount: shareAmount })).min(1).max(50),
  }),
  z.object({
    ...baseExpense,
    splitType: z.literal("PERCENT"),
    splits: z.array(z.object({ userId: userIdField, percent: z.number().min(0).max(100) })).min(1).max(50),
  }),
]);

export const settlementSchema = z.object({
  fromUserId: userIdField,
  toUserId: userIdField,
  amount: amountField,
  note: z.string().trim().max(100, "Note can be at most 100 characters").optional(),
});

export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateGroupExpenseInput = z.output<typeof createGroupExpenseSchema>;
export type SettlementInput = z.output<typeof settlementSchema>;
