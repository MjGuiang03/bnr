// One-time email links. The raw token only travels in the email; the database keeps its SHA-256 hash.
import crypto from 'node:crypto';
import { prisma } from '@/backend/db/prisma';

export type TokenType = 'verify_email' | 'reset_password' | 'verify_otp';
const TTL_MS: Record<TokenType, number> = { verify_email: 24 * 3600_000, reset_password: 3600_000, verify_otp: 10 * 60_000 };

const hash = (raw: string) => crypto.createHash('sha256').update(raw).digest('hex');

export async function issueToken(userId: string, type: TokenType): Promise<string> {
  const raw = crypto.randomBytes(32).toString('base64url');
  // One live link per purpose: older unused links stop working.
  await prisma.authToken.updateMany({ where: { userId, type, usedAt: null }, data: { usedAt: new Date() } });
  await prisma.authToken.create({
    data: { userId, type, tokenHash: hash(raw), expiresAt: new Date(Date.now() + TTL_MS[type]) },
  });
  return raw;
}

/** Marks the token used and returns its user id, or null if it is unknown, used or expired. */
export async function consumeToken(raw: string, type: TokenType): Promise<string | null> {
  if (!raw) return null;
  const row = await prisma.authToken.findUnique({ where: { tokenHash: hash(raw) } });
  if (!row || row.type !== type || row.usedAt || row.expiresAt < new Date()) return null;
  const claimed = await prisma.authToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  return claimed.count ? row.userId : null;
}

// --- Six-digit email codes ---
// Stored as SHA-256 of "userId:code", so the same code for two people never collides. A code lives 10 minutes;
// the verify route limits guesses per address.

export const OTP_TTL_MIN = 10;

/** Issues a new code for this user and cancels any earlier one. Returns the code to email. */
export async function issueOtp(userId: string): Promise<string> {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  await prisma.authToken.updateMany({ where: { userId, type: 'verify_otp', usedAt: null }, data: { usedAt: new Date() } });
  await prisma.authToken.create({
    data: { userId, type: 'verify_otp', tokenHash: hash(`${userId}:${code}`), expiresAt: new Date(Date.now() + TTL_MS.verify_otp) },
  });
  return code;
}

/** True once, if the code is this user's live code. */
export async function consumeOtp(userId: string, code: string): Promise<boolean> {
  if (!/^\d{6}$/.test(code)) return false;
  const row = await prisma.authToken.findUnique({ where: { tokenHash: hash(`${userId}:${code}`) } });
  if (!row || row.userId !== userId || row.type !== 'verify_otp' || row.usedAt || row.expiresAt < new Date()) return false;
  const claimed = await prisma.authToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  return claimed.count === 1;
}
