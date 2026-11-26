import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { setDefaultAccount } from "./banking.service";

export const makeDefault = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  const id = String(req.params.id);
  const account = await setDefaultAccount(req.user.id, id);
  res.status(200).json({ success: true, message: "Default bank account updated", data: { account } });
});
