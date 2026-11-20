import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { TopupInput } from "./wallet.schema";
import { getWalletByUserId, topupWallet } from "./wallet.service";

function requireUserId(req: Request): string {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user.id;
}

export const getWallet = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const wallet = await getWalletByUserId(requireUserId(req));
  res.status(200).json({ success: true, data: { wallet } });
});

export const topup = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const userId = requireUserId(req);
  const { amount } = req.body as TopupInput;

  const key = req.header("Idempotency-Key");
  if (key !== undefined && (key.length < 1 || key.length > 100)) {
    throw new ApiError(400, "Idempotency-Key must be 1 to 100 characters");
  }

  const result = await topupWallet(userId, amount, key);

  res.status(result.replayed ? 200 : 201).json({
    success: true,
    message: result.replayed ? "Duplicate request ignored, returning original result" : "Money added to wallet",
    data: result,
  });
});
