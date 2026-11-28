import { z } from "zod";
import { MAX_DAILY_LIMIT, MIN_DAILY_LIMIT } from "./pin.service";

const pin = z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits");
const password = z.string().min(1, "Password is required").max(128);

export const setPinSchema = z.object({ pin, password });
export const removePinSchema = z.object({ password });
export const verifyPinSchema = z.object({ pin });
export const setLimitSchema = z.object({
  limit: z
    .number()
    .min(MIN_DAILY_LIMIT, `Minimum limit is ₹${MIN_DAILY_LIMIT}`)
    .max(MAX_DAILY_LIMIT, `Maximum limit is ₹${MAX_DAILY_LIMIT}`)
    .multipleOf(0.01),
  password,
});
