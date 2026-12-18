import { NextRequest, NextResponse } from 'next/server';
import { tooMany, clientIp, HOUR } from '@/backend/http/rateLimit';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';
import { prisma } from '@/backend/db/prisma';
import { requireUser } from '@/backend/auth/guards';
import { issueToken } from '@/backend/auth/tokens';
import { sendEmail, verifyEmailMessage, appUrl } from '@/backend/services/email';

// Sends (or re-sends) the confirmation link to the signed-in user.
export async function POST(request: NextRequest) {
  if (!EMAIL_AUTH_ENABLED) return NextResponse.json({ error: 'Email verification is not turned on yet.' }, { status: 404 });
  const s = await requireUser(request);
  if (s instanceof NextResponse) return s;
  const limited = await tooMany(
    [
      { key: `verify-ip:${clientIp(request)}`, limit: 5, windowSec: HOUR },
      { key: `verify:${s.id}`, limit: 3, windowSec: HOUR },
    ],
    'Too many emails sent. Check your inbox, or try again in an hour.'
  );
  if (limited) return limited;
  const user = await prisma.user.findUnique({ where: { id: s.id } });
  if (!user) return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
  if (user.emailVerified) return NextResponse.json({ ok: true, alreadyVerified: true });
  try {
    const token = await issueToken(user.id, 'verify_email');
    const msg = verifyEmailMessage(user.name, `${appUrl()}/api/auth/verify-email?token=${token}`);
    await sendEmail(user.email, msg.subject, msg.text, msg.html);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Send verification error:', err);
    return NextResponse.json({ error: 'We couldn’t send the email. Try again in a minute.' }, { status: 502 });
  }
}
