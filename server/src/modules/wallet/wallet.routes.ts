import { Router } from "express";
import { requirePin } from "../pin/pin.middleware";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { recentContacts } from "./contacts.controller";
import { getTransactions } from "./history.controller";
import { getStatement } from "./statement.controller";
import { lookupRecipient, send } from "./transfer.controller";
import { sendSchema } from "./transfer.schema";
import { getWallet, topup } from "./wallet.controller";
import { topupSchema } from "./wallet.schema";

const router = Router();

router.use(authenticate);

router.get("/", getWallet);
router.post("/topup", validate(topupSchema), topup);
router.post("/send", requirePin, validate(sendSchema), send);
router.get("/recipient", lookupRecipient);
router.get("/transactions", getTransactions);
router.get("/statement", getStatement);

router.get("/recent-contacts", recentContacts);

export default router;
