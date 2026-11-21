import { Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { parseOrThrow } from "../../utils/parse";
import { answerQuestion } from "./assistant.service";

const askSchema = z.object({
  question: z.string().trim().min(2, "Ask a longer question").max(300, "Question can be at most 300 characters"),
});

export const ask = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  // User hamesha JWT se aata hai, request body se kabhi nahi
  if (!req.user) {
    throw new ApiError(401, "Authentication required");
  }
  const { question } = parseOrThrow(askSchema, req.body);
  const data = await answerQuestion(req.user.id, question);
  res.status(200).json({ success: true, data });
});
