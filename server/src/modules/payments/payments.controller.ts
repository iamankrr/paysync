import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { CreateOrderInput, VerifyPaymentInput } from "./payments.schema";
import { createOrder, verifyPayment } from "./payments.service";

function requireUserId(req: Request): string {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user.id;
}

export const createPaymentOrder = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { amount } = req.body as CreateOrderInput;
  const order = await createOrder(requireUserId(req), amount);
  res.status(201).json({ success: true, data: order });
});

export const verifyCheckout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await verifyPayment(requireUserId(req), req.body as VerifyPaymentInput);
  res.status(200).json({
    success: true,
    message: result.replayed ? "Payment already verified" : "Payment verified, money added to wallet",
    data: result,
  });
});
