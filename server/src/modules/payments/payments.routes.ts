import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { createPaymentOrder, verifyCheckout } from "./payments.controller";
import { createOrderSchema, verifyPaymentSchema } from "./payments.schema";

const router = Router();

router.use(authenticate);

router.post("/order", validate(createOrderSchema), createPaymentOrder);
router.post("/verify", validate(verifyPaymentSchema), verifyCheckout);

export default router;
