import { NextRequest, NextResponse } from 'next/server';
import { parseBody } from '@/backend/http/validate';
import { forgotPasswordSchema } from '@/shared/validation';
import { tooMany, clientIp, HOUR } from '@/backend/http/rateLimit';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';
import { prisma } from '@/backend/db/prisma';
import { issueToken } from '@/backend/auth/tokens';
import { sendEmail, resetPasswordMessage, appUrl } from '@/backend/services/email';

// Always answers the same way, so it cannot be used to find out which emails have accounts.
export async function POST(request: NextRequest) {
  if (!EMAIL_AUTH_ENABLED) return NextResponse.json({ error: 'Password reset is not turned on yet.' }, { status: 404 });
  const parsed = parseBody(forgotPasswordSchema, await request.json().catch(() => ({})));
  if ('response' in parsed) return parsed.response;
  const { email } = parsed.data;
  const done = NextResponse.json({ ok: true, message: 'If that email has an account, a reset link is on its way.' });
  const limited = await tooMany(
    [
      { key: `forgot-ip:${clientIp(request)}`, limit: 5, windowSec: HOUR },
      { key: `forgot:${email}`, limit: 3, windowSec: HOUR },
    ],
    'Too many reset requests. Check your inbox, or try again in an hour.'
  );
  if (limited) return limited;
  try {
    const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
    if (user) {
      const token = await issueToken(user.id, 'reset_password');
      const msg = resetPasswordMessage(user.name, `${appUrl()}/reset-password?token=${token}`);
      await sendEmail(user.email, msg.subject, msg.text, msg.html);
    }
  } catch (err) {
    console.error('Forgot password error:', err);
  }
  return done;
}
