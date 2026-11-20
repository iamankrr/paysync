import { z } from "zod";

export const sendSchema = z.object({
  to: z
    .string()
    .trim()
    .min(3, "Enter recipient's email or mobile number")
    .max(100)
    .refine(
      (v) => (v.includes("@") ? z.string().email().safeParse(v).success : /^[6-9]\d{9}$/.test(v)),
      "Enter a valid email or 10-digit mobile number",
    ),
  amount: z
    .number()
    .min(1, "Minimum transfer is ₹1")
    .max(50000, "Maximum transfer is ₹50,000 per transaction")
    .multipleOf(0.01, "Amount can have at most 2 decimal places"),
  note: z.string().trim().max(100, "Note can be at most 100 characters").optional(),
});

export type SendInput = z.infer<typeof sendSchema>;
