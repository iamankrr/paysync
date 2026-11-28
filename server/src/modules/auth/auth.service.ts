import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { signAccessToken } from "../../utils/jwt";
import { signChallenge } from "./twofa.crypto";
import {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from "./auth.schema";

const BCRYPT_ROUNDS = 12;

// Email na mile tab bhi bcrypt chalta hai, taaki response time se pata na chale ki email registered hai ya nahi
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_ROUNDS);

// passwordHash kabhi bahar nahi jayega
export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  status: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

export async function registerUser(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  try {
    return await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash,
        wallet: { create: {} },
      },
      select: publicUserSelect,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const target = (error.meta?.target as string[] | undefined) ?? [];
      const field = target.includes("phone") ? "Phone number" : "Email";
      throw new ApiError(409, `${field} is already registered`);
    }
    throw error;
  }
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  const passwordMatches = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);

  // Dono case mein same message: attacker ko pata nahi chalta ki email exist karta hai ya nahi
  if (!user || !passwordMatches) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is suspended");
  }

  // Password was right but two-factor is on: no access token yet, only a 5 minute challenge
  if (user.twoFactorEnabled) {
    return { twoFactorRequired: true as const, challengeToken: signChallenge(user.id, user.tokenVersion) };
  }

  return {
    token: signAccessToken(user.id, user.tokenVersion),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt,
    },
  };
}

// ===== Account safety: profile, password change/reset, sign out everywhere =====
const RESET_TOKEN_MINUTES = 15;
const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  try {
    return await prisma.user.update({
      where: { id: userId },
      data: { name: input.name, phone: input.phone ?? null },
      select: publicUserSelect,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError(409, "Phone number is already registered");
    }
    throw error;
  }
}

// tokenVersion +1 = is user ke saare purane tokens (har device) turant invalid.
// Naya token wapas dete hain taaki abhi wala session chalta rahe
async function bumpSessions(userId: string): Promise<string> {
  const u = await prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } }, select: { id: true, tokenVersion: true } });
  return signAccessToken(u.id, u.tokenVersion);
}

export async function changePassword(userId: string, input: ChangePasswordInput) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { passwordHash: true } });
  const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!matches) {
    throw new ApiError(400, "Current password is incorrect");
  }
  if (await bcrypt.compare(input.newPassword, user.passwordHash)) {
    throw new ApiError(400, "New password must be different from the current one");
  }
  const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  return { token: await bumpSessions(userId) };
}

export async function logoutAllDevices(userId: string) {
  return { token: await bumpSessions(userId) };
}

/**
 * Hamesha same jawab (email registered hai ya nahi, pata nahi chalta).
 * Email bhejne ka SMTP abhi configured nahi hai: development mein link response + server console mein aata hai.
 * Production mein link kahin expose nahi hota (jab tak email provider na jude).
 */
export async function requestPasswordReset(input: ForgotPasswordInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true, status: true } });
  let devResetLink: string | undefined;

  if (user && user.status === "ACTIVE") {
    const raw = randomBytes(32).toString("hex");
    await prisma.$transaction([
      // Purane unused links band: sirf latest link chalega
      prisma.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }),
      prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash: sha256(raw), expiresAt: new Date(Date.now() + RESET_TOKEN_MINUTES * 60_000) },
      }),
    ]);
    const link = `${env.CLIENT_URL}/reset-password?token=${raw}`;
    if (env.NODE_ENV !== "production") {
      console.log(`\n[DEV] Password reset link for ${input.email} (valid ${RESET_TOKEN_MINUTES} min):\n${link}\n`);
      devResetLink = link;
    }
  }
  return { devResetLink };
}

export async function resetPassword(input: ResetPasswordInput) {
  const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
  const tokenHash = sha256(input.token);

  await prisma.$transaction(async (tx) => {
    // updateMany + usedAt null: ek link ek hi baar chal sakta hai, parallel try mein bhi
    const claimed = await tx.passwordResetToken.updateMany({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (claimed.count === 0) {
      throw new ApiError(400, "Reset link is invalid or has expired");
    }
    const row = await tx.passwordResetToken.findUniqueOrThrow({ where: { tokenHash }, select: { userId: true } });
    await tx.user.update({
      where: { id: row.userId },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    });
  });
}
