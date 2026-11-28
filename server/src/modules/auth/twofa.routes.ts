import { Request, Response, Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  DisableInput,
  EnableInput,
  StartSetupInput,
  TwoFactorLoginInput,
  disableSchema,
  enableSchema,
  regenerateSchema,
  startSetupSchema,
  twoFactorLoginSchema,
} from "./twofa.schema";
import {
  disableTwoFactor,
  enableTwoFactor,
  getTwoFactorStatus,
  loginWithSecondFactor,
  regenerateBackupCodes,
  startSetup,
} from "./twofa.service";

const router = Router();

const uid = (req: Request): string => {
  if (!req.user) throw new ApiError(401, "Authentication required");
  return req.user.id;
};

// Not behind authenticate: the user has no access token yet, only the challenge from the password step
router.post(
  "/login",
  validate(twoFactorLoginSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { challengeToken, code } = req.body as TwoFactorLoginInput;
    const { token, user } = await loginWithSecondFactor(challengeToken, code);
    res.status(200).json({ success: true, message: "Login successful", data: { token, user } });
  }),
);

router.use(authenticate);

router.get(
  "/status",
  asyncHandler(async (req: Request, res: Response) => {
    res.status(200).json({ success: true, data: await getTwoFactorStatus(uid(req)) });
  }),
);

router.post(
  "/setup",
  validate(startSetupSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await startSetup(uid(req), (req.body as StartSetupInput).password);
    res.status(200).json({ success: true, data });
  }),
);

router.post(
  "/enable",
  validate(enableSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await enableTwoFactor(uid(req), (req.body as EnableInput).code);
    res.status(200).json({
      success: true,
      message: "Two-factor authentication is on. Save your backup codes now, they are shown only once.",
      data,
    });
  }),
);

router.post(
  "/disable",
  validate(disableSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { password, code } = req.body as DisableInput;
    await disableTwoFactor(uid(req), password, code);
    res.status(200).json({ success: true, message: "Two-factor authentication is off" });
  }),
);

router.post(
  "/backup-codes",
  validate(regenerateSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const { password, code } = req.body as DisableInput;
    const data = await regenerateBackupCodes(uid(req), password, code);
    res.status(200).json({ success: true, message: "New backup codes created. The old ones no longer work.", data });
  }),
);

export default router;
