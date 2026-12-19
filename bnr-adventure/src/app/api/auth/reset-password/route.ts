import { NextRequest, NextResponse } from 'next/server';
import { parseBody } from '@/backend/http/validate';
import { resetPasswordSchema } from '@/shared/validation';
import { tooMany, clientIp, MINUTE } from '@/backend/http/rateLimit';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';
import { prisma } from '@/backend/db/prisma';
import { forgetAuthState } from '@/backend/auth/currentSession';
import { consumeToken } from '@/backend/auth/tokens';
import { hashPassword } from '@/backend/auth/password';
import { passwordChanged } from '@/backend/services/notify';

export async function POST(request: NextRequest) {
  if (!EMAIL_AUTH_ENABLED) return NextResponse.json({ error: 'Password reset is not turned on yet.' }, { status: 404 });
  const limited = await tooMany([{ key: `reset:${clientIp(request)}`, limit: 10, windowSec: 15 * MINUTE }]);
  if (limited) return limited;
  const parsed = parseBody(resetPasswordSchema, await request.json().catch(() => ({})));
  if ('response' in parsed) return parsed.response;
  const { token, newPassword } = parsed.data;
  const userId = await consumeToken(token, 'reset_password');
  if (!userId) {
    return NextResponse.json({ error: 'This reset link has expired or was already used. Ask for a new one.' }, { status: 400 });
  }
  // A reset proves the user controls the inbox, so the email counts as verified too.
  await prisma.user.update({
    where: { id: userId },
    data: { password: await hashPassword(newPassword), emailVerified: new Date() },
  });
  forgetAuthState(userId); // Old sessions stop working.
  await passwordChanged(userId);
  return NextResponse.json({ ok: true });
}
