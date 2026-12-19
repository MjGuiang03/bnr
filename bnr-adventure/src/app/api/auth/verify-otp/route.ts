import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { parseBody } from '@/backend/http/validate';
import { email } from '@/shared/validation';
import { tooMany, clientIp, MINUTE } from '@/backend/http/rateLimit';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';
import { prisma } from '@/backend/db/prisma';
import { consumeOtp } from '@/backend/auth/tokens';
import { setSessionCookie } from '@/backend/auth/session';
import { passwordFingerprint } from '@/backend/auth/currentSession';

const schema = z.object({ email, code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code.') });
const WRONG = 'That code is wrong or has expired. Check it or ask for a new one.';

// Confirms the emailed code, marks the address verified and signs the traveler in.
export async function POST(request: NextRequest) {
  if (!EMAIL_AUTH_ENABLED) return NextResponse.json({ error: 'Email verification is not turned on yet.' }, { status: 404 });
  const parsed = parseBody(schema, await request.json().catch(() => ({})));
  if ('response' in parsed) return parsed.response;
  const { email: address, code } = parsed.data;
  // 5 guesses per 15 minutes per address (and 30 per network) keeps a 6-digit code safe for its 10 minutes.
  const limited = await tooMany(
    [
      { key: `otp:${address.toLowerCase()}`, limit: 5, windowSec: 15 * MINUTE },
      { key: `otp-ip:${clientIp(request)}`, limit: 30, windowSec: 15 * MINUTE },
    ],
    'Too many attempts. Wait 15 minutes, then ask for a new code.'
  );
  if (limited) return limited;

  const user = await prisma.user.findFirst({ where: { email: { equals: address.trim(), mode: 'insensitive' } } });
  if (!user || !(await consumeOtp(user.id, code))) return NextResponse.json({ error: WRONG }, { status: 400 });

  await prisma.user.update({ where: { id: user.id }, data: { emailVerified: new Date() } });
  const publicUser = {
    id: user.id, name: user.name, email: user.email, phone: user.phone ?? undefined,
    emergencyContact: user.emergencyContact ?? undefined, role: user.role, emailVerified: new Date().toISOString(),
  };
  const response = NextResponse.json({ user: publicUser });
  await setSessionCookie(response, { id: user.id, email: user.email, name: user.name, role: user.role as any, pv: passwordFingerprint(user.password ?? undefined) });
  return response;
}
