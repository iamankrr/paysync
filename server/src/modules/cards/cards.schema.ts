import { z } from "zod";

export const revealSchema = z.object({
  password: z.string().min(1, "Password is required").max(200),
});

export type RevealInput = z.infer<typeof revealSchema>;
