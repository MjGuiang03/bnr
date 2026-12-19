import { NextRequest, NextResponse } from 'next/server';
import { parseBody } from '@/backend/http/validate';
import { registerSchema } from '@/shared/validation';
import { tooMany, clientIp, HOUR } from '@/backend/http/rateLimit';
import { createUser, getUserByEmail, getUserForLogin } from '@/backend/data';
import { passwordFingerprint } from '@/backend/auth/currentSession';
import { setSessionCookie } from '@/backend/auth/session';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';
import { issueOtp, OTP_TTL_MIN } from '@/backend/auth/tokens';
import { sendEmail, otpMessage } from '@/backend/services/email';

export async function POST(request: NextRequest) {
  const limited = await tooMany(
    [{ key: `register:${clientIp(request)}`, limit: 5, windowSec: HOUR }],
    'Too many sign-ups from this network. Try again in an hour.'
  );
  if (limited) return limited;
  try {
    const parsed = parseBody(registerSchema, await request.json().catch(() => ({})));
    if ('response' in parsed) return parsed.response;
    const { name, email, password, phone, emergencyContact } = parsed.data;
    if (await getUserByEmail(email)) {
      return NextResponse.json({ error: 'An account with this email already exists. Log in instead.' }, { status: 409 });
    }

    // Always a traveler account; roles are changed by an admin.
    const user = await createUser(name, email, password, phone, emergencyContact);
    if (EMAIL_AUTH_ENABLED) {
      // No session until the code is confirmed. A failed send is fine: the form offers "Resend code".
      try {
        const msg = otpMessage(user.name, await issueOtp(user.id), OTP_TTL_MIN);
        await sendEmail(user.email, msg.subject, msg.text, msg.html);
      } catch (err) {
        console.error('Verification code email failed:', err);
      }
      return NextResponse.json({ needsVerification: true, email: user.email }, { status: 201 });
    }

    const response = NextResponse.json({ user }, { status: 201 });
    const stored = (await getUserForLogin(user.email))?.password;
    await setSessionCookie(response, { id: user.id, email: user.email, name: user.name, role: user.role as any, pv: passwordFingerprint(stored) });
    return response;
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: 'We couldn’t create your account. Try again.' }, { status: 500 });
  }
}
