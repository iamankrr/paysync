import { createHash, timingSafeEqual } from "crypto";
import { Request, Response, Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import { requirePin } from "../pin/pin.middleware";
import { CreateScheduleInput, createScheduleSchema } from "./schedule.schema";
import { runDueSchedules } from "./schedule.runner";
import { cancelSchedule, createSchedule, listSchedules, pauseSchedule, resumeSchedule } from "./schedule.service";

export const internalRouter = Router();

const digest = (v: string) => createHash("sha256").update(v).digest();

// External cron (GitHub Actions / cron-job.org) yahan hit karta hai. Secret nahi to endpoint hai hi nahi.
internalRouter.post(
  "/run-schedules",
  asyncHandler(async (req: Request, res: Response) => {
    const secret = process.env.CRON_SECRET;
    if (!secret || secret.length < 16) throw new ApiError(404, "Not found");
    const provided = req.header("x-cron-secret") ?? "";
    if (!timingSafeEqual(digest(provided), digest(secret))) throw new ApiError(401, "Invalid cron secret");
    res.status(200).json({ success: true, data: await runDueSchedules() });
  }),
);

const router = Router();
router.use(authenticate);

const uid = (req: Request): string => {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user.id;
};
const idOf = (req: Request): string => String(req.params.id);

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    res.status(200).json({ success: true, data: { schedules: await listSchedules(uid(req)) } });
  }),
);

router.post(
  "/",
  requirePin,
  validate(createScheduleSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const schedule = await createSchedule(uid(req), req.body as CreateScheduleInput);
    res.status(201).json({ success: true, message: "Payment scheduled", data: { schedule } });
  }),
);

router.post(
  "/:id/pause",
  asyncHandler(async (req: Request, res: Response) => {
    await pauseSchedule(uid(req), idOf(req));
    res.status(200).json({ success: true, message: "Paused" });
  }),
);

router.post(
  "/:id/resume",
  asyncHandler(async (req: Request, res: Response) => {
    await resumeSchedule(uid(req), idOf(req));
    res.status(200).json({ success: true, message: "Resumed" });
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req: Request, res: Response) => {
    await cancelSchedule(uid(req), idOf(req));
    res.status(200).json({ success: true, message: "Cancelled" });
  }),
);

export default router;
