import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { cancel, create, history, list, pay, update } from "./subscription.controller";

const router = Router();

router.use(authenticate);

router.get("/", list);
router.post("/", create);
router.patch("/:id", update);
router.post("/:id/pay", pay);
router.post("/:id/cancel", cancel);
router.get("/:id/history", history);

export default router;
