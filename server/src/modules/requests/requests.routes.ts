import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { requirePin } from "../pin/pin.middleware";
import { cancel, create, decline, list, pay } from "./requests.controller";
import { createRequestSchema } from "./requests.schema";

const router = Router();

router.use(authenticate);

router.post("/", validate(createRequestSchema), create);
router.get("/", list);
router.post("/:id/pay", requirePin, pay);
router.post("/:id/decline", decline);
router.post("/:id/cancel", cancel);

export default router;
