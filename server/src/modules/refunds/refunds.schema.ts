import { z } from "zod";

export const refundSchema = z.object({
  transactionId: z.string().uuid("Invalid transaction id"),
  amount: z.number().min(0.01, "Minimum refund is ₹0.01").max(50000).multipleOf(0.01, "At most 2 decimal places").optional(),
  reason: z.string().trim().max(80, "Reason can be at most 80 characters").optional(),
});
export type RefundInput = z.infer<typeof refundSchema>;
