import { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { assertPin, assertWithinDailyLimit } from "./pin.service";

// Client header bhejta hai: X-Payment-Pin
export async function requirePin(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new ApiError(401, "Authentication required");
    const raw = req.header("X-Payment-Pin");
    await assertPin(req.user.id, raw && /^\d{4}$/.test(raw) ? raw : raw ? "x" : undefined);
    next();
  } catch (err) {
    next(err);
  }
}

// Card se bhejne ke order par: paisa kharch hone se pehle limit dekh lo
export async function precheckDailyLimit(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) throw new ApiError(401, "Authentication required");
    const amount = (req.body as { amount?: unknown })?.amount;
    if (typeof amount === "number" && Number.isFinite(amount) && amount > 0) {
      await assertWithinDailyLimit(prisma, req.user.id, new Prisma.Decimal(amount.toFixed(2)));
    }
    next();
  } catch (err) {
    next(err);
  }
}
