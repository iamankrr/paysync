import { Request, Response, Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { requirePin } from "../pin/pin.middleware";
import { RefundInput, refundSchema } from "./refunds.schema";
import { getRefundInfo, refundTransaction } from "./refunds.service";

const router = Router();
router.use(authenticate);

const uid = (req: Request): string => {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user.id;
};

router.get(
  "/:transactionId",
  asyncHandler(async (req: Request, res: Response) => {
    const id = String(req.params.transactionId);
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError(400, "Invalid transaction id");
    res.status(200).json({ success: true, data: await getRefundInfo(uid(req), id) });
  }),
);

router.post(
  "/",
  requirePin,
  validate(refundSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const key = req.header("Idempotency-Key");
    if (key !== undefined && (key.length < 1 || key.length > 90)) {
      throw new ApiError(400, "Idempotency-Key must be 1 to 90 characters");
    }
    const result = await refundTransaction(uid(req), req.body as RefundInput, key);
    res.status(result.replayed ? 200 : 201).json({
      success: true,
      message: result.replayed ? "Duplicate request ignored, returning original result" : "Refund sent",
      data: result,
    });
  }),
);

export default router;
