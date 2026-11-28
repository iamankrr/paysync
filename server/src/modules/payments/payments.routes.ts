import { Router } from "express";
import { precheckDailyLimit, requirePin } from "../pin/pin.middleware";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { createPaymentOrder, createSendPaymentOrder, verifyCheckout } from "./payments.controller";
import { listUsedCards, removeUsedCard } from "./usedCards";
import { createOrderSchema, createSendOrderSchema, verifyPaymentSchema } from "./payments.schema";

const router = Router();

router.use(authenticate);

router.post("/order", validate(createOrderSchema), createPaymentOrder);
router.post("/send-order", requirePin, precheckDailyLimit, validate(createSendOrderSchema), createSendPaymentOrder);
router.post("/verify", validate(verifyPaymentSchema), verifyCheckout);

router.get("/cards", listUsedCards);
router.delete("/cards/:id", removeUsedCard);

export default router;
