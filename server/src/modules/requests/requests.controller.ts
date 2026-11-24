import { Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { CreateRequestInput, listQuerySchema } from "./requests.schema";
import {
  cancelRequest,
  createRequest,
  declineRequest,
  listRequests,
  payRequest,
} from "./requests.service";

function userIdOf(req: Request): string {
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  return req.user.id;
}

function idOf(req: Request): string {
  const parsed = z.string().uuid().safeParse(String(req.params.id));
  if (!parsed.success) {
    throw new ApiError(400, "Invalid request id");
  }
  return parsed.data;
}

export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const request = await createRequest(userIdOf(req), req.body as CreateRequestInput);
  res.status(201).json({ success: true, message: "Payment request sent", data: { request } });
});

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, "Invalid query. Use box=incoming|outgoing and an optional status");
  }
  const data = await listRequests(userIdOf(req), parsed.data.box, parsed.data.status);
  res.status(200).json({ success: true, data });
});

export const pay = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await payRequest(userIdOf(req), idOf(req));
  res.status(result.replayed ? 200 : 201).json({
    success: true,
    message: result.replayed ? "Already paid, returning original result" : "Request paid",
    data: result,
  });
});

export const decline = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const request = await declineRequest(userIdOf(req), idOf(req));
  res.status(200).json({ success: true, message: "Request declined", data: { request } });
});

export const cancel = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const request = await cancelRequest(userIdOf(req), idOf(req));
  res.status(200).json({ success: true, message: "Request cancelled", data: { request } });
});
