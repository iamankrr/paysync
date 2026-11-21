import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { ask } from "./assistant.controller";

const router = Router();

router.use(authenticate);
router.post("/ask", ask);

export default router;
