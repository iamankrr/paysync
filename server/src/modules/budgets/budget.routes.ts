import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { list, remove, set } from "./budget.controller";

const router = Router();

router.use(authenticate);

router.get("/", list);
router.put("/", set);
router.delete("/:id", remove);

export default router;
