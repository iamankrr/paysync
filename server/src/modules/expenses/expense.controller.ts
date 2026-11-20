import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { parseOrThrow } from "../../utils/parse";
import { suggestCategory } from "./expense.categories";
import {
  createExpenseSchema,
  idParamSchema,
  listQuerySchema,
  suggestQuerySchema,
  summaryQuerySchema,
  updateExpenseSchema,
} from "./expense.schema";
import { createExpense, deleteExpense, getSummary, listExpenses, updateExpense } from "./expense.service";

function userIdOf(req: Request): string {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user.id;
}

export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const input = parseOrThrow(createExpenseSchema, req.body);
  const expense = await createExpense(userIdOf(req), input);
  res.status(201).json({ success: true, message: "Record added", data: { expense } });
});

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const query = parseOrThrow(listQuerySchema, req.query);
  const data = await listExpenses(userIdOf(req), query);
  res.status(200).json({ success: true, data });
});

export const summary = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { month } = parseOrThrow(summaryQuerySchema, req.query);
  const data = await getSummary(userIdOf(req), month);
  res.status(200).json({ success: true, data });
});

export const suggest = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  userIdOf(req);
  const { description, type } = parseOrThrow(suggestQuerySchema, req.query);
  res.status(200).json({ success: true, data: { category: suggestCategory(description, type) } });
});

export const update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = parseOrThrow(idParamSchema, req.params.id);
  const input = parseOrThrow(updateExpenseSchema, req.body);
  const expense = await updateExpense(userIdOf(req), id, input);
  res.status(200).json({ success: true, message: "Record updated", data: { expense } });
});

export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = parseOrThrow(idParamSchema, req.params.id);
  await deleteExpense(userIdOf(req), id);
  res.status(200).json({ success: true, message: "Record deleted" });
});
