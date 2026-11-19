import { Router } from "express";
import { validate } from "../../middleware/validate";
import { register } from "./auth.controller";
import { registerSchema } from "./auth.schema";

const router = Router();

router.post("/register", validate(registerSchema), register);

export default router;