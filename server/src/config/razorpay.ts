import Razorpay from "razorpay";
import { env } from "./env";

// Only TEST keys are accepted (see env.ts), so no real money can ever move.
export const razorpay = new Razorpay({
  key_id: env.RAZORPAY_KEY_ID,
  key_secret: env.RAZORPAY_KEY_SECRET,
});
