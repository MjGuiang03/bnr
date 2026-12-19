import { NextRequest, NextResponse } from 'next/server';
import { parseBody } from '@/backend/http/validate';
import { loginSchema } from '@/shared/validation';
import { tooMany, clientIp, MINUTE } from '@/backend/http/rateLimit';
import { getUserForLogin } from '@/backend/data';
import { verifyPassword, hashPassword, BCRYPT_COST } from '@/backend/auth/password';
import { prisma } from '@/backend/db/prisma';
import { setSessionCookie } from '@/backend/auth/session';
import { passwordFingerprint, forgetAuthState } from '@/backend/auth/currentSession';
import { USE_DATABASE, EMAIL_AUTH_ENABLED } from '@/shared/config/features';

// Compared against when the email has no account, so a wrong email takes as long as a wrong password.
const DUMMY_HASH = '$2a$12$mv/Ysrgaq4coCKsYBVfpaO6Hsweqhx2Hk23QwzNg0z.6V4fzv9XtO';

export async function POST(request: NextRequest) {
  try {
    const parsed = parseBody(loginSchema, await request.json().catch(() => ({})));
    if ('response' in parsed) return parsed.response;
    const { email, password } = parsed.data;
    const ip = clientIp(request);
    const limited = await tooMany(
      [
        { key: `login:${ip}:${email}`, limit: 10, windowSec: 15 * MINUTE },
        { key: `login-ip:${ip}`, limit: 50, windowSec: 15 * MINUTE },
      ],
      'Too many sign-in attempts. Wait 15 minutes and try again.'
    );
    if (limited) return limited;

    const user = await getUserForLogin(email);
    const stored: string | undefined = user?.password ?? undefined;
    // bcrypt hashes start with $2. Plain text only exists for the built-in demo accounts in browser-storage mode,
    // so it is refused in database mode.
    const isHash = !!stored && stored.startsWith('$2');
    const matches = await verifyPassword(password, isHash ? stored! : DUMMY_HASH);
    const ok = isHash ? matches : !USE_DATABASE && !!stored && stored === password;
    if (!user || !ok) {
      return NextResponse.json({ error: 'Email or password is incorrect.' }, { status: 401 });
    }

    // Travelers must confirm their email first. Staff accounts (seeded admin) are exempt.
    if (EMAIL_AUTH_ENABLED && user.role === 'USER' && !(user as any).emailVerified) {
      return NextResponse.json(
        { error: 'Confirm your email first. We can send you a new code.', needsVerification: true, email: user.email },
        { status: 403 }
      );
    }

    // Older accounts were hashed with a lower cost. Upgrade them now, so every login takes the same time.
    let pvSource = stored;
    // A bcrypt hash looks like $2b$10$..., where 10 is the cost.
    if (USE_DATABASE && isHash && Number(stored!.slice(4, 6)) < BCRYPT_COST) {
      const upgraded = await hashPassword(password);
      const saved = await prisma.user.update({ where: { id: user.id }, data: { password: upgraded } }).then(() => true, () => false);
      if (saved) {
        pvSource = upgraded;
        forgetAuthState(user.id);
      }
    }

    const publicUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone ?? undefined,
      emergencyContact: user.emergencyContact ?? undefined,
      role: user.role,
    };
    const response = NextResponse.json({ user: publicUser });
    await setSessionCookie(response, { id: user.id, email: user.email, name: user.name, role: user.role, pv: passwordFingerprint(pvSource) });
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'We couldn’t sign you in. Try again.' }, { status: 500 });
  }
}
