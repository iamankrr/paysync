import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { freeze, myCard, physicalRequest, reveal, unfreeze } from "./cards.controller";
import { revealSchema } from "./cards.schema";

const router = Router();

router.use(authenticate);

router.get("/me", myCard);
router.post("/freeze", freeze);
router.post("/unfreeze", unfreeze);
router.post("/physical-request", physicalRequest);
router.post("/reveal", validate(revealSchema), reveal);

export default router;
