import { Request, Response } from "express";
import { z } from "zod";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { buildStatementCsv } from "./statement.service";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const statementQuerySchema = z.object({
  from: date,
  to: date,
  type: z.enum(["TOPUP", "TRANSFER", "REFUND", "WITHDRAWAL"]).optional(),
  status: z.enum(["COMPLETED", "PENDING", "FAILED"]).optional(),
  direction: z.enum(["DEBIT", "CREDIT"]).optional(),
});

export const getStatement = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) throw new ApiError(401, "Authentication required");
  const parsed = statementQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    throw new ApiError(400, "Invalid query. Use from and to as YYYY-MM-DD");
  }
  const csv = await buildStatementCsv(req.user.id, parsed.data);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="paysync-statement-${parsed.data.from}-to-${parsed.data.to}.csv"`,
  );
  res.setHeader("Cache-Control", "no-store");
  res.status(200).send(csv);
});
