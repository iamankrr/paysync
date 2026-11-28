import { Router } from "express";
import twoFactorRoutes from "./twofa.routes";
import { authenticate, requireRole } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import {
  changeMyPassword,
  forgotPassword,
  login,
  logoutEverywhere,
  me,
  register,
  resetMyPassword,
  updateMyProfile,
} from "./auth.controller";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from "./auth.schema";

const router = Router();

router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);
router.use("/2fa", twoFactorRoutes);
router.get("/me", authenticate, me);
router.patch("/profile", authenticate, validate(updateProfileSchema), updateMyProfile);
router.post("/change-password", authenticate, validate(changePasswordSchema), changeMyPassword);
router.post("/logout-all", authenticate, logoutEverywhere);
router.post("/forgot-password", validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", validate(resetPasswordSchema), resetMyPassword);

// TEMPORARY: sirf role-based access test karne ke liye, baad mein hata denge
router.get("/admin-check", authenticate, requireRole("ADMIN"), (_req, res) => {
  res.status(200).json({ success: true, message: "You are an admin" });
});

export default router;