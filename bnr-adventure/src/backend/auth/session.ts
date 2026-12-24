// Signed session cookie. Uses `jose` so it works in API routes and in the proxy (src/proxy.ts).
import { SignJWT, jwtVerify } from 'jose';
import type { NextRequest, NextResponse } from 'next/server';

// __Host- cookies are only accepted over HTTPS, for this exact host, at path / (no subdomain can set them).
export const SESSION_COOKIE = process.env.NODE_ENV === 'production' ? '__Host-bnr-token' : 'bnr-token';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export type SessionRole = 'USER' | 'COORDINATOR' | 'ADMIN';
export interface Session {
  id: string;
  email: string;
  name: string;
  role: SessionRole;
  /** Password fingerprint at sign-in (see currentSession.ts). */
  pv?: string;
}

function secretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET is missing or shorter than 32 characters. Set it in .env and on Vercel.');
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(session: Session): Promise<string> {
  return new SignJWT({ ...session })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secretKey());
}

export async function readSession(req: NextRequest): Promise<Session | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    const { id, email, name, role, pv } = payload as unknown as Session;
    if (!id || !role) return null;
    return { id, email, name, role, pv };
  } catch {
    return null;
  }
}

export async function setSessionCookie(res: NextResponse, session: Session): Promise<void> {
  res.cookies.set(SESSION_COOKIE, await signSession(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  });
  // Legacy, readable role cookie: no longer trusted anywhere, cleared on login.
  res.cookies.set('bnr-role', '', { path: '/', maxAge: 0 });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0, secure: process.env.NODE_ENV === 'production' });
  res.cookies.set('bnr-token', '', { path: '/', maxAge: 0 });
  res.cookies.set('bnr-role', '', { path: '/', maxAge: 0 });
}

export const isStaff = (s: Session | null) => s?.role === 'ADMIN' || s?.role === 'COORDINATOR';
export const isAdmin = (s: Session | null) => s?.role === 'ADMIN';
