import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from "./auth.schema";
import {
  changePassword,
  loginUser,
  logoutAllDevices,
  registerUser,
  requestPasswordReset,
  resetPassword,
  updateProfile,
} from "./auth.service";

export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const user = await registerUser(req.body as RegisterInput);

  res.status(201).json({
    success: true,
    message: "Account created successfully",
    data: { user },
  });
});

export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await loginUser(req.body as LoginInput);

  if ("twoFactorRequired" in result) {
    res.status(200).json({
      success: true,
      message: "Two-factor code required",
      data: { twoFactorRequired: true, challengeToken: result.challengeToken },
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: { token: result.token, user: result.user },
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

export const updateMyProfile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");
  const user = await updateProfile(req.user.id, req.body as UpdateProfileInput);
  res.status(200).json({ success: true, message: "Profile updated", data: { user } });
});

export const changeMyPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");
  const { token } = await changePassword(req.user.id, req.body as ChangePasswordInput);
  res.status(200).json({ success: true, message: "Password changed. Other devices were signed out.", data: { token } });
});

export const logoutEverywhere = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");
  const { token } = await logoutAllDevices(req.user.id);
  res.status(200).json({ success: true, message: "Signed out of all other devices", data: { token } });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { devResetLink } = await requestPasswordReset(req.body as ForgotPasswordInput);
  res.status(200).json({
    success: true,
    message: "If that email is registered, a reset link has been sent.",
    data: devResetLink ? { devResetLink } : {},
  });
});

export const resetMyPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await resetPassword(req.body as ResetPasswordInput);
  res.status(200).json({ success: true, message: "Password updated. You can log in now." });
});
