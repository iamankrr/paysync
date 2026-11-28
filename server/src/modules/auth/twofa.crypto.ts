import crypto from "crypto";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";

// ===== TOTP (RFC 6238): 6 digits, 30 second steps, HMAC-SHA1. Works with Google Authenticator, Authy, 1Password... =====
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const STEP_SECONDS = 30;

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

export function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/=+$/, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx === -1) throw new Error("Invalid base32 secret");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateSecret(): string {
  return base32Encode(crypto.randomBytes(20)); // 160 bits, 32 characters
}

export function hotp(key: Buffer, counter: number): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac("sha1", key).update(msg).digest();
  const offset = h[h.length - 1] & 0x0f;
  const bin = ((h[offset] & 0x7f) << 24) | (h[offset + 1] << 16) | (h[offset + 2] << 8) | h[offset + 3];
  return String(bin % 1_000_000).padStart(6, "0");
}

export const currentStep = (now = Date.now()): number => Math.floor(now / 1000 / STEP_SECONDS);

/**
 * Returns the matched time step, or null. Accepts one step either side (clock drift).
 * A step that is <= lastStep is refused, so the same code can never be used twice (replay protection).
 */
export function verifyTotp(secretB32: string, code: string, lastStep: number | null, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const key = base32Decode(secretB32);
  const cur = currentStep(now);
  let matched: number | null = null;
  for (const step of [cur - 1, cur, cur + 1]) {
    const ok = crypto.timingSafeEqual(Buffer.from(hotp(key, step)), Buffer.from(code));
    if (ok && (lastStep === null || step > lastStep) && matched === null) matched = step;
  }
  return matched;
}

export function otpauthUri(email: string, secretB32: string): string {
  const label = `PaySync:${encodeURIComponent(email)}`;
  return `otpauth://totp/${label}?secret=${secretB32}&issuer=PaySync&algorithm=SHA1&digits=6&period=${STEP_SECONDS}`;
}

// ===== Keys: everything is derived from secrets that already exist, so no new environment variable is needed =====
const derive = (secret: string, info: string): Buffer =>
  Buffer.from(crypto.hkdfSync("sha256", secret, "paysync-2fa", info, 32));

const secretKey = () => derive(env.CARD_SECRET, "totp-secret-v1");
const backupKey = () => derive(env.CARD_SECRET, "backup-code-v1");
const challengeKey = () => derive(env.JWT_SECRET, "2fa-challenge-v1");

/** AES-256-GCM. The TOTP secret is never stored in plain text. */
export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", secretKey(), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), ct.toString("base64")].join(":");
}

export function decryptSecret(blob: string): string {
  const [v, iv, tag, ct] = blob.split(":");
  if (v !== "v1" || !iv || !tag || !ct) throw new Error("Unsupported secret format");
  const decipher = crypto.createDecipheriv("aes-256-gcm", secretKey(), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64")), decipher.final()]).toString("utf8");
}

// ===== Backup codes: 10 characters (about 50 bits), shown once, stored only as a keyed hash =====
const BACKUP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export function generateBackupCode(): string {
  let raw = "";
  for (let i = 0; i < 10; i++) raw += BACKUP_ALPHABET[crypto.randomInt(BACKUP_ALPHABET.length)];
  return `${raw.slice(0, 5)}-${raw.slice(5)}`;
}

/** "abcde-fghjk" -> "ABCDEFGHJK", or null when it cannot be a backup code */
export function normalizeBackupCode(input: string): string | null {
  const n = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^[A-Z0-9]{10}$/.test(n) ? n : null;
}

export const hashBackupCode = (normalized: string): string =>
  crypto.createHmac("sha256", backupKey()).update(normalized).digest("hex");

// ===== Login challenge: proves "password was correct", valid 5 minutes, useless as an access token =====
// Signed with a DIFFERENT key than access tokens, so it can never be accepted by the authenticate middleware.
export function signChallenge(userId: string, tokenVersion: number): string {
  return jwt.sign({ tv: tokenVersion, p: "2fa" }, challengeKey(), { subject: userId, expiresIn: "5m" });
}

export function verifyChallenge(token: string): { userId: string; tokenVersion: number } {
  const decoded = jwt.verify(token, challengeKey());
  if (typeof decoded === "string" || !decoded.sub || decoded.p !== "2fa" || typeof decoded.tv !== "number") {
    throw new Error("Invalid challenge");
  }
  return { userId: decoded.sub, tokenVersion: decoded.tv };
}
