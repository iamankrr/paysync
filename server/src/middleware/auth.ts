import { Role } from "@prisma/client";
import { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma";
import { publicUserSelect } from "../modules/auth/auth.service";
import { ApiError } from "../utils/ApiError";
import { asyncHandler } from "../utils/asyncHandler";
import { verifyAccessToken } from "../utils/jwt";

// Token check karta hai aur req.user set karta hai
export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
      throw new ApiError(401, "Authentication required");
    }

    let userId: string;
    let tokenVersion: number;
    try {
      ({ userId, tokenVersion } = verifyAccessToken(header.slice(7)));
    } catch {
      throw new ApiError(401, "Invalid or expired token");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { ...publicUserSelect, tokenVersion: true },
    });

    if (!user) {
      throw new ApiError(401, "Invalid or expired token");
    }
    if (user.status !== "ACTIVE") {
      throw new ApiError(403, "Your account is suspended");
    }

    // Password change / reset / "sign out everywhere" ke baad purane tokens yahin rok diye jate hain
    if (user.tokenVersion !== tokenVersion) {
      throw new ApiError(401, "Session expired. Please log in again");
    }

    const { tokenVersion: _tv, ...publicUser } = user;
    req.user = publicUser;
    next();
  },
);

// Role check. authenticate ke baad lagana hai
export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, "Authentication required"));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ApiError(403, "You do not have permission to access this resource"));
      return;
    }
    next();
  };