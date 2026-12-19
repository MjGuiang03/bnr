import { NextRequest, NextResponse } from 'next/server';
import { parseBody } from '@/backend/http/validate';
import { changePasswordSchema } from '@/shared/validation';
import { tooMany, MINUTE } from '@/backend/http/rateLimit';
import { prisma } from '@/backend/db/prisma';
import { verifyPassword, hashPassword } from '@/backend/auth/password';
import { requireUser } from '@/backend/auth/guards';
import { setSessionCookie } from '@/backend/auth/session';
import { passwordFingerprint, forgetAuthState } from '@/backend/auth/currentSession';
import { passwordChanged } from '@/backend/services/notify';

// Change your own password. The current password is checked on the server.
export async function POST(request: NextRequest) {
  const s = await requireUser(request);
  if (s instanceof NextResponse) return s;
  const limited = await tooMany([{ key: `password:${s.id}`, limit: 10, windowSec: 15 * MINUTE }]);
  if (limited) return limited;
  const parsed = parseBody(changePasswordSchema, await request.json().catch(() => ({})));
  if ('response' in parsed) return parsed.response;
  const { currentPassword, newPassword } = parsed.data;
  const user = await prisma.user.findUnique({ where: { id: s.id } });
  if (!user?.password || !(await verifyPassword(currentPassword, user.password))) {
    return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 403 });
  }
  const hash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: s.id }, data: { password: hash } });
  // Signs out every other device; this one gets a fresh session.
  forgetAuthState(s.id);
  await passwordChanged(s.id);
  const response = NextResponse.json({ ok: true });
  await setSessionCookie(response, { id: s.id, email: s.email, name: s.name, role: s.role, pv: passwordFingerprint(hash) });
  return response;
}
