import { Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { parseOrThrow } from "../../utils/parse";
import {
  getAdminStats,
  listUsers,
  updateUserStatus as modelUpdateUserStatus,
  listMerchants,
  updateMerchantStatus as modelUpdateMerchantStatus,
  listSystemTransactions,
} from "./admin.model";

const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  status: z.string().optional(),
});

export const getStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const stats = await getAdminStats();
  res.status(200).json({ success: true, data: stats });
});

export const getUsers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { page, limit, search, status } = parseOrThrow(paginationSchema, req.query);
  const result = await listUsers(page, limit, search, status as any);
  res.status(200).json({ success: true, data: result });
});

export const updateUserStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id as string;
  const { status } = z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) }).parse(req.body);
  const user = await modelUpdateUserStatus(id, status);
  res.status(200).json({ success: true, data: user });
});

export const getMerchants = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { page, limit, status } = parseOrThrow(paginationSchema, req.query);
  const result = await listMerchants(page, limit, status as any);
  res.status(200).json({ success: true, data: result });
});

export const updateMerchantStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = req.params.id as string;
  const { status } = z.object({ status: z.enum(["ACTIVE", "SUSPENDED", "PENDING_VERIFICATION"]) }).parse(req.body);
  const merchant = await modelUpdateMerchantStatus(id, status);
  res.status(200).json({ success: true, data: merchant });
});

export const getTransactions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { page, limit } = parseOrThrow(paginationSchema, req.query);
  const result = await listSystemTransactions(page, limit);
  res.status(200).json({ success: true, data: result });
});
