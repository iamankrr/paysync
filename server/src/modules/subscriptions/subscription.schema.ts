import { z } from "zod";
import { DATE_RE } from "../../utils/istDate";
import { PAYMENT_METHODS } from "../expenses/expense.categories";
import { isValidYmd } from "./subscription.dates";

const nameField = z.string().trim().min(2, "Name must be at least 2 characters").max(50, "Name can be at most 50 characters");
const amountField = z
  .number()
  .min(1, "Amount must be at least ₹1")
  .max(10000000, "Amount cannot exceed ₹1,00,00,000")
  .multipleOf(0.01, "Amount can have at most 2 decimal places");
const cycleField = z.enum(["WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"]);
const dateField = z.string().regex(DATE_RE, "Date must be YYYY-MM-DD").refine(isValidYmd, "Enter a valid date");

export const createSubscriptionSchema = z.object({
  name: nameField,
  amount: amountField,
  billingCycle: cycleField,
  nextPaymentDate: dateField,
});

export const updateSubscriptionSchema = z
  .object({
    name: nameField.optional(),
    amount: amountField.optional(),
    billingCycle: cycleField.optional(),
    nextPaymentDate: dateField.optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: "Provide at least one field to update" });

export const paySchema = z.object({
  dueDate: dateField,
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
});

export const idSchema = z.string().uuid("Invalid id");

export type CreateSubscriptionInput = z.output<typeof createSubscriptionSchema>;
export type UpdateSubscriptionInput = z.output<typeof updateSubscriptionSchema>;
export type PayInput = z.output<typeof paySchema>;
