import { Router } from "express";
import { requirePin } from "../pin/pin.middleware";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { add, list, remove, withdrawToBank } from "./banking.controller";
import { makeDefault } from "./banking.default.controller";
import { addAccountSchema, withdrawSchema } from "./banking.schema";

const router = Router();

router.use(authenticate);

router.get("/accounts", list);
router.post("/accounts", validate(addAccountSchema), add);
router.delete("/accounts/:id", remove);
router.patch("/accounts/:id/default", makeDefault);
router.post("/withdraw", requirePin, validate(withdrawSchema), withdrawToBank);

export default router;
