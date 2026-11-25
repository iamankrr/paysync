import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { add, list, remove, withdrawToBank } from "./banking.controller";
import { addAccountSchema, withdrawSchema } from "./banking.schema";

const router = Router();

router.use(authenticate);

router.get("/accounts", list);
router.post("/accounts", validate(addAccountSchema), add);
router.delete("/accounts/:id", remove);
router.post("/withdraw", validate(withdrawSchema), withdrawToBank);

export default router;
