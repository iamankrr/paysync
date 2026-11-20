import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import {
  addGroupMember,
  create,
  createExpense,
  createGroupSettlement,
  detail,
  list,
  listExpenses,
  listGroupSettlements,
  removeExpense,
  removeGroupMember,
} from "./group.controller";

const router = Router();

router.use(authenticate);

router.post("/", create);
router.get("/", list);
router.get("/:id", detail);
router.post("/:id/members", addGroupMember);
router.delete("/:id/members/:userId", removeGroupMember);
router.post("/:id/expenses", createExpense);
router.get("/:id/expenses", listExpenses);
router.delete("/:id/expenses/:expenseId", removeExpense);
router.post("/:id/settlements", createGroupSettlement);
router.get("/:id/settlements", listGroupSettlements);

export default router;
