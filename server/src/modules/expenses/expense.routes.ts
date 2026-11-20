import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { create, list, remove, suggest, summary, update } from "./expense.controller";

const router = Router();

router.use(authenticate);

// /summary aur /suggest-category, /:id se pehle hone chahiye
router.get("/summary", summary);
router.get("/suggest-category", suggest);
router.get("/", list);
router.post("/", create);
router.patch("/:id", update);
router.delete("/:id", remove);

export default router;
