import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { list, read, readAll } from "./notifications.controller";

const router = Router();

router.use(authenticate);

router.get("/", list);
router.post("/read-all", readAll);
router.post("/:id/read", read);

export default router;
