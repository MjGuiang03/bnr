// One-time email links. The raw token only travels in the email; the database keeps its SHA-256 hash.
import crypto from 'node:crypto';
import { prisma } from '@/backend/db/prisma';

export type TokenType = 'verify_email' | 'reset_password';
const TTL_MS: Record<TokenType, number> = { verify_email: 24 * 3600_000, reset_password: 3600_000 };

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
