import { z } from "zod";

export const createOrderSchema = z.object({
  amount: z
    .number()
    .min(1, "Minimum top-up is ₹1")
    .max(50000, "Maximum top-up is ₹50,000 per transaction")
    .multipleOf(0.01, "Amount can have at most 2 decimal places"),
});

export const createSendOrderSchema = z.object({
  to: z.string().trim().min(3, "Enter the receiver's email or mobile number").max(100),
  amount: z
    .number()
    .min(1, "Minimum amount is ₹1")
    .max(50000, "Maximum amount is ₹50,000 per transaction")
    .multipleOf(0.01, "Amount can have at most 2 decimal places"),
  note: z.string().trim().max(100, "Note can be at most 100 characters").optional(),
});

export const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().min(1).max(100),
  razorpayPaymentId: z.string().min(1).max(100),
  razorpaySignature: z.string().min(1).max(200),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CreateSendOrderInput = z.infer<typeof createSendOrderSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
