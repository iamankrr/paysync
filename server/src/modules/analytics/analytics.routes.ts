import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { daily, insights, monthly } from "./analytics.controller";

const router = Router();

router.use(authenticate);

router.get("/daily", daily);
router.get("/monthly", monthly);
router.get("/insights", insights);

export default router;
