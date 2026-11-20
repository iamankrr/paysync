import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { parseOrThrow } from "../../utils/parse";
import { budgetQuerySchema, idSchema, setBudgetSchema } from "./budget.schema";
import { deleteBudget, getBudgetStatus, setBudget } from "./budget.service";

function userIdOf(req: Request): string {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user.id;
}

export const set = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { category, limit } = parseOrThrow(setBudgetSchema, req.body);
  const budget = await setBudget(userIdOf(req), category, limit);
  res.status(200).json({ success: true, message: "Budget saved", data: { budget } });
});

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { month } = parseOrThrow(budgetQuerySchema, req.query);
  const data = await getBudgetStatus(userIdOf(req), month);
  res.status(200).json({ success: true, data });
});

export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = parseOrThrow(idSchema, req.params.id);
  await deleteBudget(userIdOf(req), id);
  res.status(200).json({ success: true, message: "Budget deleted" });
});
