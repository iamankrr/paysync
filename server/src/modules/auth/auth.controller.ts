import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { RegisterInput } from "./auth.schema";
import { registerUser } from "./auth.service";

export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = await registerUser(req.body as RegisterInput);

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: { user },
  });
});