import { z } from "zod";

export const topupSchema = z.object({
  amount: z
    .number()
    .min(1, "Minimum top-up is ₹1")
    .max(50000, "Maximum top-up is ₹50,000 per transaction")
    .multipleOf(0.01, "Amount can have at most 2 decimal places"),
});

export type TopupInput = z.infer<typeof topupSchema>;
