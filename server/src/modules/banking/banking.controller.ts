import { Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { AddAccountInput, WithdrawInput } from "./banking.schema";
import { addAccount, listAccounts, removeAccount, withdraw } from "./banking.service";

function userIdOf(req: Request): string {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user.id;
}

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const accounts = await listAccounts(userIdOf(req));
  res.status(200).json({ success: true, data: { accounts } });
});

export const add = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const account = await addAccount(userIdOf(req), req.body as AddAccountInput);
  res.status(201).json({ success: true, message: "Bank account linked", data: { account } });
});

export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = z.string().uuid().safeParse(String(req.params.id));
  if (!id.success) throw new ApiError(400, "Invalid bank account id");
  await removeAccount(userIdOf(req), id.data);
  res.status(200).json({ success: true, message: "Bank account removed" });
});

export const withdrawToBank = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const key = req.header("idempotency-key")?.trim().slice(0, 100) || undefined;
  const result = await withdraw(userIdOf(req), req.body as WithdrawInput, key);
  res.status(result.replayed ? 200 : 201).json({
    success: true,
    message: result.replayed ? "Already processed, returning original result" : "Withdrawal successful (simulated)",
    data: result,
  });
});
