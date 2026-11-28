import { Request, Response, Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { removePinSchema, setLimitSchema, setPinSchema, verifyPinSchema } from "./pin.schema";
import { assertPin, getPinStatus, removePin, setDailyLimit, setPin } from "./pin.service";

const router = Router();
router.use(authenticate);

const uid = (req: Request): string => {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user.id;
};

router.get(
  "/status",
  asyncHandler(async (req: Request, res: Response) => {
    res.status(200).json({ success: true, data: await getPinStatus(uid(req)) });
  }),
);

router.post(
  "/set",
  validate(setPinSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { pin, password } = req.body as { pin: string; password: string };
    await setPin(uid(req), pin, password);
    res.status(200).json({ success: true, message: "Payment PIN saved" });
  }),
);

router.post(
  "/remove",
  validate(removePinSchema),
  asyncHandler(async (req: Request, res: Response) => {
    await removePin(uid(req), (req.body as { password: string }).password);
    res.status(200).json({ success: true, message: "Payment PIN removed" });
  }),
);

router.post(
  "/verify",
  validate(verifyPinSchema),
  asyncHandler(async (req: Request, res: Response) => {
    await assertPin(uid(req), (req.body as { pin: string }).pin);
    res.status(200).json({ success: true, message: "PIN verified" });
  }),
);

router.put(
  "/limit",
  validate(setLimitSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { limit, password } = req.body as { limit: number; password: string };
    await setDailyLimit(uid(req), limit, password);
    res.status(200).json({ success: true, message: "Daily limit updated", data: await getPinStatus(uid(req)) });
  }),
);

export default router;
