import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { parseOrThrow } from "../../utils/parse";
import {
  addMemberSchema,
  createGroupExpenseSchema,
  createGroupSchema,
  idSchema,
  pageQuerySchema,
  settlementSchema,
} from "./group.schema";
import {
  addGroupExpense,
  addMember,
  createGroup,
  createSettlement,
  deleteGroupExpense,
  getGroupDetail,
  listGroupExpenses,
  listGroups,
  listSettlements,
  removeMember,
} from "./group.service";

function userIdOf(req: Request): string {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user.id;
}

export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { name } = parseOrThrow(createGroupSchema, req.body);
  const group = await createGroup(userIdOf(req), name);
  res.status(201).json({ success: true, message: "Group created", data: { group } });
});

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const groups = await listGroups(userIdOf(req));
  res.status(200).json({ success: true, data: { groups } });
});

export const detail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const groupId = parseOrThrow(idSchema, req.params.id);
  const data = await getGroupDetail(userIdOf(req), groupId);
  res.status(200).json({ success: true, data });
});

export const addGroupMember = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const groupId = parseOrThrow(idSchema, req.params.id);
  const { identifier } = parseOrThrow(addMemberSchema, req.body);
  const member = await addMember(userIdOf(req), groupId, identifier);
  res.status(201).json({ success: true, message: "Member added", data: { member } });
});

export const removeGroupMember = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const groupId = parseOrThrow(idSchema, req.params.id);
  const targetUserId = parseOrThrow(idSchema, req.params.userId);
  await removeMember(userIdOf(req), groupId, targetUserId);
  res.status(200).json({ success: true, message: "Member removed" });
});

export const createExpense = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const groupId = parseOrThrow(idSchema, req.params.id);
  const input = parseOrThrow(createGroupExpenseSchema, req.body);
  const expense = await addGroupExpense(userIdOf(req), groupId, input);
  res.status(201).json({ success: true, message: "Expense added", data: { expense } });
});

export const listExpenses = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const groupId = parseOrThrow(idSchema, req.params.id);
  const { page, limit } = parseOrThrow(pageQuerySchema, req.query);
  const data = await listGroupExpenses(userIdOf(req), groupId, page, limit);
  res.status(200).json({ success: true, data });
});

export const removeExpense = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const groupId = parseOrThrow(idSchema, req.params.id);
  const expenseId = parseOrThrow(idSchema, req.params.expenseId);
  await deleteGroupExpense(userIdOf(req), groupId, expenseId);
  res.status(200).json({ success: true, message: "Expense deleted" });
});

export const createGroupSettlement = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const groupId = parseOrThrow(idSchema, req.params.id);
  const input = parseOrThrow(settlementSchema, req.body);
  const settlement = await createSettlement(userIdOf(req), groupId, input);
  res.status(201).json({ success: true, message: "Settlement recorded", data: { settlement } });
});

export const listGroupSettlements = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const groupId = parseOrThrow(idSchema, req.params.id);
  const { page, limit } = parseOrThrow(pageQuerySchema, req.query);
  const data = await listSettlements(userIdOf(req), groupId, page, limit);
  res.status(200).json({ success: true, data });
});
