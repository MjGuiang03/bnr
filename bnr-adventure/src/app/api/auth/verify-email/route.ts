import { NextRequest, NextResponse } from 'next/server';
import { EMAIL_AUTH_ENABLED } from '@/shared/config/features';
import { prisma } from '@/backend/db/prisma';
import { consumeToken } from '@/backend/auth/tokens';

// The link in the confirmation email lands here, then redirects to the app.
export async function GET(request: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, request.url));
  if (!EMAIL_AUTH_ENABLED) return to('/home');
  const token = new URL(request.url).searchParams.get('token') || '';
  const userId = await consumeToken(token, 'verify_email');
  if (!userId) return to('/home?verified=expired');
  await prisma.user.update({ where: { id: userId }, data: { emailVerified: new Date() } });
  return to('/home?verified=1');
}
