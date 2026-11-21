import { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { parseOrThrow } from "../../utils/parse";
import { createSubscriptionSchema, idSchema, paySchema, updateSubscriptionSchema } from "./subscription.schema";
import {
  cancelSubscription,
  createSubscription,
  getHistory,
  listSubscriptions,
  payInstallment,
  updateSubscription,
} from "./subscription.service";

function userIdOf(req: Request): string {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user.id;
}

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const data = await listSubscriptions(userIdOf(req));
  res.status(200).json({ success: true, data });
});

export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const input = parseOrThrow(createSubscriptionSchema, req.body);
  const subscription = await createSubscription(userIdOf(req), input);
  res.status(201).json({ success: true, message: "Subscription added", data: { subscription } });
});

export const update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = parseOrThrow(idSchema, req.params.id);
  const input = parseOrThrow(updateSubscriptionSchema, req.body);
  const subscription = await updateSubscription(userIdOf(req), id, input);
  res.status(200).json({ success: true, message: "Subscription updated", data: { subscription } });
});

export const pay = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = parseOrThrow(idSchema, req.params.id);
  const input = parseOrThrow(paySchema, req.body);
  const data = await payInstallment(userIdOf(req), id, input);
  res.status(201).json({ success: true, message: "Payment recorded", data });
});

export const cancel = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = parseOrThrow(idSchema, req.params.id);
  const subscription = await cancelSubscription(userIdOf(req), id);
  res.status(200).json({ success: true, message: "Subscription cancelled", data: { subscription } });
});

export const history = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const id = parseOrThrow(idSchema, req.params.id);
  const data = await getHistory(userIdOf(req), id);
  res.status(200).json({ success: true, data });
});
