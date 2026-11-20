import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { getWallet, topup } from "./wallet.controller";
import { topupSchema } from "./wallet.schema";

const router = Router();

router.use(authenticate);

router.get("/", getWallet);
router.post("/topup", validate(topupSchema), topup);

export default router;
