import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { SendInput } from "./transfer.schema";
import { findRecipient, sendMoney } from "./transfer.service";

export const send = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const key = req.header("Idempotency-Key");
  if (key !== undefined && (key.length < 1 || key.length > 100)) {
    throw new ApiError(400, "Idempotency-Key must be 1 to 100 characters");
  }

  const result = await sendMoney(req.user.id, req.body as SendInput, key);

  res.status(result.replayed ? 200 : 201).json({
    success: true,
    message: result.replayed ? "Duplicate request ignored, returning original result" : "Money sent successfully",
    data: result,
  });
});

// Send Money screen par receiver ka naam dikhane ke liye
export const lookupRecipient = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const query = typeof req.query.query === "string" ? req.query.query.trim() : "";
  if (query.length < 3 || query.length > 100) {
    throw new ApiError(400, "Enter recipient's email or mobile number");
  }

  const recipient = await findRecipient(query);
  if (!recipient || recipient.status !== "ACTIVE") {
    throw new ApiError(404, "Recipient not found");
  }
  if (recipient.id === req.user.id) {
    throw new ApiError(400, "You cannot send money to yourself");
  }

  res.status(200).json({ success: true, data: { name: recipient.name } });
});
