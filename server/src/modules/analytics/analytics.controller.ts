import { Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { MONTH_RE } from "../../utils/istDate";
import { parseOrThrow } from "../../utils/parse";
import { getDailySeries, getInsights, getMonthlySeries } from "./analytics.service";

const monthQuery = z.object({
  month: z.string().regex(MONTH_RE, "month must be YYYY-MM").optional(),
});
const monthlyQuery = z.object({
  months: z.coerce.number().int().min(1).max(12).default(6),
});

function userIdOf(req: Request): string {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user.id;
}

export const daily = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { month } = parseOrThrow(monthQuery, req.query);
  const data = await getDailySeries(userIdOf(req), month);
  res.status(200).json({ success: true, data });
});

export const monthly = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { months } = parseOrThrow(monthlyQuery, req.query);
  const data = await getMonthlySeries(userIdOf(req), months);
  res.status(200).json({ success: true, data });
});

export const insights = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { month } = parseOrThrow(monthQuery, req.query);
  const data = await getInsights(userIdOf(req), month);
  res.status(200).json({ success: true, data });
});
