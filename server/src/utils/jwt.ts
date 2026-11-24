import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";

// Token mein sirf userId (sub) rakhte hain. Role har request par DB se aata hai
export function signAccessToken(userId: string, tokenVersion: number): string {
  return jwt.sign({ tv: tokenVersion }, env.JWT_SECRET, {
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });
}

export function verifyAccessToken(token: string): { userId: string; tokenVersion: number } {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === "string" || !decoded.sub) {
    throw new Error("Invalid token payload");
  }
  // Purane tokens (tv nahi) ko 0 maante hain
  return { userId: decoded.sub, tokenVersion: typeof decoded.tv === "number" ? decoded.tv : 0 };
}