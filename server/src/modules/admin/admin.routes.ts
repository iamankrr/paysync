import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth";
import {
  getStats,
  getUsers,
  updateUserStatus,
  getMerchants,
  updateMerchantStatus,
  getTransactions,
} from "./admin.controller";

const router = Router();

router.use(authenticate, requireRole("ADMIN"));

router.get("/stats", getStats);

router.get("/users", getUsers);
router.patch("/users/:id/status", updateUserStatus);

router.get("/merchants", getMerchants);
router.patch("/merchants/:id/status", updateMerchantStatus);

router.get("/transactions", getTransactions);

export default router;