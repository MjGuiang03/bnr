// The session for API routes (Node runtime). It checks the signed cookie and then the database,
// so a session stops working when the account is deleted, its role changes, or its password changes.
// Middleware (edge) only checks the signature; every API call it leads to is checked here.
import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { readSession, type Session, type SessionRole } from '@/backend/auth/session';
import { USE_DATABASE } from '@/shared/config/features';
import { prisma } from '@/backend/db/prisma';

/** Short fingerprint of the stored password hash. It changes whenever the password changes. */
export const passwordFingerprint = (hash: string | null | undefined) =>
  crypto.createHash('sha256').update(hash ?? '').digest('base64url').slice(0, 16);

type AuthState = { role: SessionRole; pv: string } | null;
const CACHE_MS = 30_000;
const g = globalThis as unknown as { __bnrAuthState?: Map<string, { at: number; state: AuthState }> };
const cache = (g.__bnrAuthState ??= new Map());

async function authState(userId: string): Promise<AuthState> {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.state;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, password: true } });
  const state: AuthState = user ? { role: user.role as SessionRole, pv: passwordFingerprint(user.password) } : null;
  if (cache.size > 5000) cache.clear();
  cache.set(userId, { at: Date.now(), state });
  return state;
}

/** Drop the cached state so the next request reads the database (after a password or role change). */
export function forgetAuthState(userId: string) {
  cache.delete(userId);
}

export async function getSession(req: NextRequest): Promise<Session | null> {
  const s = await readSession(req);
  if (!s || !USE_DATABASE) return s;
  try {
    const state = await authState(s.id);
    if (!state || state.pv !== s.pv) return null;
    // The role always comes from the database, so a demotion applies within 30 seconds.
    return { ...s, role: state.role };
  } catch (err) {
    console.error('Session check failed:', err);
    return null;
  }
}
