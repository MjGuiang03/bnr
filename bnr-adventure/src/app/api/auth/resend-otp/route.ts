import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { parseBody } from '@/backend/http/validate';
import { email } from '@/shared/validation';
import { tooMany, clientIp, HOUR } from '@/backend/http/rateLimit';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';
import { prisma } from '@/backend/db/prisma';
import { issueOtp, OTP_TTL_MIN } from '@/backend/auth/tokens';
import { sendEmail, otpMessage } from '@/backend/services/email';

// Sends a fresh code. Answers the same whether or not the address has an account.
export async function POST(request: NextRequest) {
  if (!EMAIL_AUTH_ENABLED) return NextResponse.json({ error: 'Email verification is not turned on yet.' }, { status: 404 });
  const parsed = parseBody(z.object({ email }), await request.json().catch(() => ({})));
  if ('response' in parsed) return parsed.response;
  const address = parsed.data.email;
  const limited = await tooMany(
    [
      { key: `otp-send:${address.toLowerCase()}`, limit: 5, windowSec: HOUR },
      { key: `otp-send-ip:${clientIp(request)}`, limit: 15, windowSec: HOUR },
    ],
    'Too many codes sent. Check your inbox, or try again in an hour.'
  );
  if (limited) return limited;
  try {
    const user = await prisma.user.findFirst({ where: { email: { equals: address.trim(), mode: 'insensitive' } } });
    if (user && !user.emailVerified) {
      const msg = otpMessage(user.name, await issueOtp(user.id), OTP_TTL_MIN);
      await sendEmail(user.email, msg.subject, msg.text, msg.html);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Resend code error:', err);
    return NextResponse.json({ error: 'We couldn’t send the email. Try again in a minute.' }, { status: 502 });
  }
}
