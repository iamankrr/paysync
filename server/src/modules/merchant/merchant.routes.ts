import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import {
  createProfile,
  getMyProfile,
  getProfile,
  updateProfile,
  createQr,
  listQrCodes,
  getQrCode,
  updateQrStatus,
  createPaymentLink,
  listPaymentLinks,
  getPaymentLink,
  updatePaymentLinkStatus,
  listSettlements,
  getStats,
  getPublicPaymentLink,
} from "./merchant.controller";

const router = Router();

// Public endpoint (no auth)
router.get("/payment-links/public/:token", getPublicPaymentLink);

// Protected routes
router.use(authenticate);

router.post("/profile", createProfile);
router.get("/profile/me", getMyProfile);
router.get("/profile/:id", getProfile);
router.patch("/profile", updateProfile);

router.post("/qr-codes", createQr);
router.get("/qr-codes", listQrCodes);
router.get("/qr-codes/:code", getQrCode);
router.patch("/qr-codes/:id", updateQrStatus);

router.post("/payment-links", createPaymentLink);
router.get("/payment-links", listPaymentLinks);
router.get("/payment-links/:token", getPaymentLink);
router.patch("/payment-links/:id", updatePaymentLinkStatus);

router.get("/settlements", listSettlements);
router.get("/stats", getStats);

export default router;