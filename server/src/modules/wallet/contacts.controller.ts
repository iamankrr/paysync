import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { getRecentContacts } from "./contacts.service";

export const recentContacts = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  const contacts = await getRecentContacts(req.user.id);
  res.status(200).json({ success: true, data: { contacts } });
});
