import bcrypt from "bcryptjs";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/ApiError";
import { signAccessToken } from "../../utils/jwt";
import { publicUserSelect } from "./auth.service";
import {
  decryptSecret,
  encryptSecret,
  generateBackupCode,
  generateSecret,
  hashBackupCode,
  normalizeBackupCode,
  otpauthUri,
  verifyChallenge,
  verifyTotp,
} from "./twofa.crypto";

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;
const BACKUP_CODE_COUNT = 8;

const userSelect = {
  ...publicUserSelect,
  passwordHash: true,
  tokenVersion: true,
  twoFactorEnabled: true,
  twoFactorSecretEnc: true,
  twoFactorLastStep: true,
  twoFactorLockedUntil: true,
} as const;

async function loadUser(userId: string) {
  return prisma.user.findUniqueOrThrow({ where: { id: userId }, select: userSelect });
}
type LoadedUser = Awaited<ReturnType<typeof loadUser>>;

function assertNotLocked(u: LoadedUser): void {
  if (u.twoFactorLockedUntil && u.twoFactorLockedUntil > new Date()) {
    throw new ApiError(429, "Too many wrong attempts. Please try again in 15 minutes.");
  }
}

// Wrong password or wrong code: 5 in a row locks two-factor actions for this account for 15 minutes
async function recordFailure(userId: string): Promise<void> {
  const u = await prisma.user.update({
    where: { id: userId },
    data: { twoFactorFailed: { increment: 1 } },
    select: { twoFactorFailed: true },
  });
  if (u.twoFactorFailed >= MAX_FAILS) {
    await prisma.user.update({
      where: { id: userId },
      data: { twoFactorFailed: 0, twoFactorLockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) },
    });
  }
}

async function clearFailures(userId: string): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { twoFactorFailed: 0, twoFactorLockedUntil: null } });
}

async function checkPassword(u: LoadedUser, password: string): Promise<void> {
  if (!(await bcrypt.compare(password, u.passwordHash))) {
    await recordFailure(u.id);
    throw new ApiError(400, "Password is incorrect");
  }
}

/** Accepts a 6-digit authenticator code OR one backup code. Each can be used only once. */
async function consumeSecondFactor(u: LoadedUser, rawCode: string): Promise<boolean> {
  const raw = rawCode.trim();
  if (/^\d{6}$/.test(raw)) {
    if (!u.twoFactorSecretEnc) return false;
    const step = verifyTotp(decryptSecret(u.twoFactorSecretEnc), raw, u.twoFactorLastStep);
    if (step === null) return false;
    // Atomic claim: two parallel requests with the same code cannot both succeed
    const claimed = await prisma.user.updateMany({
      where: { id: u.id, OR: [{ twoFactorLastStep: null }, { twoFactorLastStep: { lt: step } }] },
      data: { twoFactorLastStep: step },
    });
    return claimed.count === 1;
  }
  const normalized = normalizeBackupCode(raw);
  if (!normalized) return false;
  const claimed = await prisma.twoFactorBackupCode.updateMany({
    where: { userId: u.id, codeHash: hashBackupCode(normalized), usedAt: null },
    data: { usedAt: new Date() },
  });
  return claimed.count === 1;
}

function newBackupCodes(): { plain: string[]; hashes: string[] } {
  const plain = Array.from({ length: BACKUP_CODE_COUNT }, generateBackupCode);
  const hashes = plain.map((c) => hashBackupCode(normalizeBackupCode(c) as string));
  return { plain, hashes };
}

export async function getTwoFactorStatus(userId: string) {
  const u = await loadUser(userId);
  const backupCodesLeft = u.twoFactorEnabled
    ? await prisma.twoFactorBackupCode.count({ where: { userId, usedAt: null } })
    : 0;
  return { enabled: u.twoFactorEnabled, backupCodesLeft };
}

// Step 1: needs the password, so a stolen browser session alone cannot enrol somebody else's authenticator
export async function startSetup(userId: string, password: string) {
  const u = await loadUser(userId);
  assertNotLocked(u);
  if (u.twoFactorEnabled) throw new ApiError(409, "Two-factor authentication is already on");
  await checkPassword(u, password);

  const secret = generateSecret();
  await prisma.user.update({
    where: { id: userId },
    data: { twoFactorSecretEnc: encryptSecret(secret), twoFactorLastStep: null },
  });
  return { secret, otpauthUri: otpauthUri(u.email, secret) };
}

// Step 2: the user proves the authenticator works, then we switch it on and show backup codes ONCE
export async function enableTwoFactor(userId: string, code: string) {
  const u = await loadUser(userId);
  assertNotLocked(u);
  if (u.twoFactorEnabled) throw new ApiError(409, "Two-factor authentication is already on");
  if (!u.twoFactorSecretEnc) throw new ApiError(400, "Start the setup first");

  const step = verifyTotp(decryptSecret(u.twoFactorSecretEnc), code.trim(), null);
  if (step === null) {
    await recordFailure(userId);
    throw new ApiError(400, "That code is not correct. Check your authenticator app and try again.");
  }

  const { plain, hashes } = newBackupCodes();
  await prisma.$transaction([
    prisma.twoFactorBackupCode.deleteMany({ where: { userId } }),
    prisma.twoFactorBackupCode.createMany({ data: hashes.map((codeHash) => ({ userId, codeHash })) }),
    prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabled: true, twoFactorLastStep: step, twoFactorFailed: 0, twoFactorLockedUntil: null },
    }),
  ]);
  return { backupCodes: plain };
}

export async function disableTwoFactor(userId: string, password: string, code: string) {
  const u = await loadUser(userId);
  assertNotLocked(u);
  if (!u.twoFactorEnabled) throw new ApiError(400, "Two-factor authentication is not on");
  await checkPassword(u, password);
  if (!(await consumeSecondFactor(u, code))) {
    await recordFailure(userId);
    throw new ApiError(400, "That code is not correct");
  }
  await prisma.$transaction([
    prisma.twoFactorBackupCode.deleteMany({ where: { userId } }),
    prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: false,
        twoFactorSecretEnc: null,
        twoFactorLastStep: null,
        twoFactorFailed: 0,
        twoFactorLockedUntil: null,
      },
    }),
  ]);
}

export async function regenerateBackupCodes(userId: string, password: string, code: string) {
  const u = await loadUser(userId);
  assertNotLocked(u);
  if (!u.twoFactorEnabled) throw new ApiError(400, "Two-factor authentication is not on");
  await checkPassword(u, password);
  if (!(await consumeSecondFactor(u, code))) {
    await recordFailure(userId);
    throw new ApiError(400, "That code is not correct");
  }
  const { plain, hashes } = newBackupCodes();
  await prisma.$transaction([
    prisma.twoFactorBackupCode.deleteMany({ where: { userId } }),
    prisma.twoFactorBackupCode.createMany({ data: hashes.map((codeHash) => ({ userId, codeHash })) }),
  ]);
  await clearFailures(userId);
  return { backupCodes: plain };
}

// Second half of login: challenge token (password was right) + authenticator or backup code
export async function loginWithSecondFactor(challengeToken: string, code: string) {
  let userId: string;
  let tokenVersion: number;
  try {
    ({ userId, tokenVersion } = verifyChallenge(challengeToken));
  } catch {
    throw new ApiError(401, "Login session expired. Please log in again.");
  }

  const u = await prisma.user.findUnique({ where: { id: userId }, select: userSelect });
  if (!u || u.tokenVersion !== tokenVersion || !u.twoFactorEnabled) {
    throw new ApiError(401, "Login session expired. Please log in again.");
  }
  if (u.status !== "ACTIVE") throw new ApiError(403, "Your account is suspended");
  assertNotLocked(u);

  if (!(await consumeSecondFactor(u, code))) {
    await recordFailure(userId);
    throw new ApiError(401, "That code is not correct");
  }
  await clearFailures(userId);

  return {
    token: signAccessToken(u.id, u.tokenVersion),
    user: {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt,
    },
  };
}
