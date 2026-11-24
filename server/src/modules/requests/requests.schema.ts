import { z } from "zod";

export const createRequestSchema = z.object({
  from: z
    .string()
    .trim()
    .min(3, "Enter the email or mobile number of the person who should pay")
    .max(100)
    .refine(
      (v) => (v.includes("@") ? z.string().email().safeParse(v).success : /^[6-9]\d{9}$/.test(v)),
      "Enter a valid email or 10-digit mobile number",
    ),
  amount: z
    .number()
    .min(1, "Minimum request is ₹1")
    .max(50000, "Maximum request is ₹50,000")
    .multipleOf(0.01, "Amount can have at most 2 decimal places"),
  note: z.string().trim().max(100, "Note can be at most 100 characters").optional(),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export const listQuerySchema = z.object({
  box: z.enum(["incoming", "outgoing"]).default("incoming"),
  status: z.enum(["PENDING", "PAID", "DECLINED", "CANCELLED"]).optional(),
});
