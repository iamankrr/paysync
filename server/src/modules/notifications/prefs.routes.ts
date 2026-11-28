import { Request, Response, Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";

const router = Router();
router.use(authenticate);

const uid = (req: Request): string => {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user.id;
};

const prefsSchema = z.object({ moneyReceived: z.boolean(), requests: z.boolean() });

async function read(userId: string) {
  const u = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { notifyMoney: true, notifyRequests: true },
  });
  return { moneyReceived: u.notifyMoney, requests: u.notifyRequests, securityAlerts: true };
}

router.get(
  "/",
  asyncHandler(async (req: Request, res: Response) => {
    res.status(200).json({ success: true, data: await read(uid(req)) });
  }),
);

router.put(
  "/",
  validate(prefsSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof prefsSchema>;
    await prisma.user.update({
      where: { id: uid(req) },
      data: { notifyMoney: body.moneyReceived, notifyRequests: body.requests },
    });
    res.status(200).json({ success: true, message: "Preferences saved", data: await read(uid(req)) });
  }),
);

export default router;
