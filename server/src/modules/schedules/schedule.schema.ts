import { z } from "zod";

export const createScheduleSchema = z.object({
  to: z
    .string()
    .trim()
    .min(3, "Enter recipient's email or mobile number")
    .max(100)
    .refine(
      (v) => (v.includes("@") ? z.string().email().safeParse(v).success : /^[6-9]\d{9}$/.test(v)),
      "Enter a valid email or 10-digit mobile number",
    ),
  amount: z.number().min(1, "Minimum amount is ₹1").max(50000, "Maximum is ₹50,000").multipleOf(0.01, "At most 2 decimal places"),
  note: z.string().trim().max(80, "Note can be at most 80 characters").optional(),
  frequency: z.enum(["ONCE", "WEEKLY", "MONTHLY"]),
  startAt: z.string().datetime({ offset: true, message: "Choose a valid date and time" }),
});
export type CreateScheduleInput = z.infer<typeof createScheduleSchema>;
