import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { LoginInput, RegisterInput } from "./auth.schema";
import { loginUser, registerUser } from "./auth.service";

export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = await registerUser(req.body as RegisterInput);

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: { user },
  });
});

export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { token, user } = await loginUser(req.body as LoginInput);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: { token, user },
  });
});

export const me = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }

  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});