import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/backend/auth/currentSession';
import { getUserById } from '@/backend/data';

// Returns the signed-in user, or 401. Pages use it to confirm the cached profile is still valid.
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session) return NextResponse.json({ user: null }, { status: 401 });
  const user = await getUserById(session.id);
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user }, { headers: { 'Cache-Control': 'no-store' } });
}
