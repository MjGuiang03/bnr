import { NextRequest, NextResponse } from 'next/server';
import { checkSession } from '@/backend/auth/currentSession';
import { clearSessionCookie } from '@/backend/auth/session';
import { getUserById } from '@/backend/data';

/**
 * 401 with no user. A cookie that can never work again is removed, so the proxy (which checks only
 * the signature) stops treating this browser as signed in, and `/` shows the landing page again.
 */
function signedOut(removeCookie: boolean) {
  const res = NextResponse.json({ user: null }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  if (removeCookie) clearSessionCookie(res);
  return res;
}

// Returns the signed-in user, or 401. Pages use it to confirm the cached profile is still valid.
export async function GET(req: NextRequest) {
  const { session, invalid } = await checkSession(req);
  if (!session) return signedOut(invalid);
  const user = await getUserById(session.id);
  if (!user) return signedOut(true);
  return NextResponse.json({ user }, { headers: { 'Cache-Control': 'no-store' } });
}
