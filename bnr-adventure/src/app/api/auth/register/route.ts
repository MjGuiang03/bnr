import { NextRequest, NextResponse } from 'next/server';
import { parseBody } from '@/backend/http/validate';
import { registerSchema } from '@/shared/validation';
import { tooMany, clientIp, HOUR } from '@/backend/http/rateLimit';
import { createUser, getUserByEmail, getUserForLogin } from '@/backend/data';
import { passwordFingerprint } from '@/backend/auth/currentSession';
import { setSessionCookie } from '@/backend/auth/session';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';
import { issueToken } from '@/backend/auth/tokens';
import { sendEmail, verifyEmailMessage, appUrl } from '@/backend/services/email';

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
      // Account works right away; the link only confirms the address. A failed send must not block signup.
      issueToken(user.id, 'verify_email')
        .then((token) => {
          const msg = verifyEmailMessage(user.name, `${appUrl()}/api/auth/verify-email?token=${token}`);
          return sendEmail(user.email, msg.subject, msg.text, msg.html);
        })
        .catch((err) => console.error('Verification email failed:', err));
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
