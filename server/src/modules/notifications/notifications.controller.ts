import { Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { listNotifications, markAllRead, markRead } from "./notifications.service";

function userIdOf(req: Request): string {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user.id;
}

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = z.coerce.number().int().min(1).max(50).default(30).safeParse(req.query.limit);
  if (!parsed.success) throw new ApiError(400, "limit must be 1 to 50");
  const data = await listNotifications(userIdOf(req), parsed.data);
  res.status(200).json({ success: true, data });
});

export const read = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = z.string().uuid().safeParse(String(req.params.id));
  if (!id.success) throw new ApiError(400, "Invalid notification id");
  const unreadCount = await markRead(userIdOf(req), id.data);
  res.status(200).json({ success: true, data: { unreadCount } });
});

export const readAll = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const unreadCount = await markAllRead(userIdOf(req));
  res.status(200).json({ success: true, data: { unreadCount } });
});
