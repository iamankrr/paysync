import { z } from "zod";

const code = z.string().trim().min(6, "Enter the 6-digit code").max(20, "Code is too long");

export const startSetupSchema = z.object({ password: z.string().min(1, "Password is required").max(72) });
export const enableSchema = z.object({ code });
export const disableSchema = z.object({ password: z.string().min(1, "Password is required").max(72), code });
export const regenerateSchema = disableSchema;
export const twoFactorLoginSchema = z.object({
  challengeToken: z.string().trim().min(20, "Login session expired. Please log in again").max(2000),
  code,
});

export type StartSetupInput = z.infer<typeof startSetupSchema>;
export type EnableInput = z.infer<typeof enableSchema>;
export type DisableInput = z.infer<typeof disableSchema>;
export type TwoFactorLoginInput = z.infer<typeof twoFactorLoginSchema>;
