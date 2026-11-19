import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";

// Token mein sirf userId (sub) rakhte hain. Role har request par DB se aata hai
export function signAccessToken(userId: string): string {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });
}

export function verifyAccessToken(token: string): { userId: string } {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === "string" || !decoded.sub) {
    throw new Error("Invalid token payload");
  }
  return { userId: decoded.sub };
}