import { Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { listTransactions } from "./history.service";

const historyQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  type: z.enum(["TOPUP", "TRANSFER", "REFUND", "WITHDRAWAL"]).optional(),
  status: z.enum(["COMPLETED", "PENDING", "FAILED"]).optional(),
  direction: z.enum(["DEBIT", "CREDIT"]).optional(),
});

export const getTransactions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  const parsed = historyQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, "Invalid query. Check type, status, direction, page and limit");
  }

  const data = await listTransactions(req.user.id, parsed.data);
  res.status(200).json({ success: true, data });
});
