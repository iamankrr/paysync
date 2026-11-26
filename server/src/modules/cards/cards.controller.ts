import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { RevealInput } from "./cards.schema";
import { getMyCard, requestPhysical, revealCard, setFrozen } from "./cards.service";

function requireUserId(req: Request): string {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user.id;
}

export const myCard = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const card = await getMyCard(requireUserId(req));
  res.status(200).json({ success: true, data: { card } });
});

export const freeze = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const card = await setFrozen(requireUserId(req), true);
  res.status(200).json({ success: true, message: "Card frozen", data: { card } });
});

export const unfreeze = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const card = await setFrozen(requireUserId(req), false);
  res.status(200).json({ success: true, message: "Card unfrozen", data: { card } });
});

export const physicalRequest = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const card = await requestPhysical(requireUserId(req));
  res.status(200).json({ success: true, message: "Physical card request recorded (demo, nothing is shipped)", data: { card } });
});

export const reveal = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { password } = req.body as RevealInput;
  const secrets = await revealCard(requireUserId(req), password);
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ success: true, data: secrets });
});
