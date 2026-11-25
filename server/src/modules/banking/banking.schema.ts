import { z } from "zod";

export const addAccountSchema = z.object({
  bankName: z.string().trim().min(2, "Enter the bank name").max(40),
  holderName: z.string().trim().min(2, "Enter the account holder name").max(60),
  accountNumber: z.string().trim().regex(/^\d{9,18}$/, "Account number must be 9 to 18 digits"),
  ifsc: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter a valid IFSC code (for example HDFC0001234)"),
});

export const withdrawSchema = z.object({
  amount: z
    .number()
    .min(1, "Minimum withdrawal is ₹1")
    .max(50000, "Maximum withdrawal is ₹50,000")
    .multipleOf(0.01, "Amount can have at most 2 decimal places"),
  bankAccountId: z.string().uuid("Choose a bank account"),
});

export type AddAccountInput = z.infer<typeof addAccountSchema>;
export type WithdrawInput = z.infer<typeof withdrawSchema>;
