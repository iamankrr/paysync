import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { CreateOrderInput, CreateSendOrderInput, VerifyPaymentInput } from "./payments.schema";
import { createOrder, createSendOrder, verifyPayment } from "./payments.service";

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

export const createSendPaymentOrder = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const order = await createSendOrder(requireUserId(req), req.body as CreateSendOrderInput);
  res.status(201).json({ success: true, data: order });
});

export const verifyCheckout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await verifyPayment(requireUserId(req), req.body as VerifyPaymentInput);
  const message = result.replayed
    ? "Payment already verified"
    : result.sent
      ? `Payment verified, ₹${result.amount.toString()} sent to ${result.sent.recipientName}`
      : "Payment verified, money added to wallet";
  res.status(200).json({ success: true, message, data: result });
});
