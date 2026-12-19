import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/backend/auth/guards';
import { parseBody } from '@/backend/http/validate';
import { tooMany, MINUTE } from '@/backend/http/rateLimit';
import { prisma } from '@/backend/db/prisma';
import { verifyPassword } from '@/backend/auth/password';
import { clearSessionCookie } from '@/backend/auth/session';
import { forgetAuthState } from '@/backend/auth/currentSession';
import { USE_DATABASE } from '@/shared/config/features';

const schema = z.object({
  password: z.string({ error: 'Enter your password.' }).min(1, 'Enter your password.').max(200),
});

// Right to erasure (RA 10173). Personal details are removed; booking and payment rows stay, without
// a name or contact, because tax and accounting law requires keeping them.
export async function POST(request: NextRequest) {
  const s = await requireUser(request);
  if (s instanceof NextResponse) return s;
  if (!USE_DATABASE) return NextResponse.json({ error: 'Account deletion is not available in demo mode.' }, { status: 400 });
  const limited = await tooMany([{ key: `delete-account:${s.id}`, limit: 5, windowSec: 15 * MINUTE }]);
  if (limited) return limited;
  const parsed = parseBody(schema, await request.json().catch(() => ({})));
  if ('response' in parsed) return parsed.response;

  const user = await prisma.user.findUnique({ where: { id: s.id } });
  if (!user?.password || !(await verifyPassword(parsed.data.password, user.password))) {
    return NextResponse.json({ error: 'Password is incorrect.' }, { status: 403 });
  }
  if (user.role !== 'USER') {
    return NextResponse.json({ error: 'Staff accounts are removed by an admin, not from Settings.' }, { status: 403 });
  }

  // Coordinators need the joiner's details for a trip that has not happened yet.
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = await prisma.booking.count({
    where: { userId: s.id, status: { in: ['pending', 'confirmed'] }, date: { gte: today } },
  });
  if (upcoming > 0) {
    return NextResponse.json(
      { error: `You have ${upcoming} upcoming trip${upcoming > 1 ? 's' : ''}. Cancel ${upcoming > 1 ? 'them' : 'it'} first, or wait until after the trip, then delete your account.` },
      { status: 409 }
    );
  }

  const where = { userId: s.id };
  await prisma.$transaction([
    prisma.bookingWaiver.deleteMany({ where }),
    prisma.review.deleteMany({ where }),
    prisma.supportTicket.deleteMany({ where }),
    prisma.notification.deleteMany({ where }),
    prisma.authToken.deleteMany({ where }),
    prisma.pushSubscription.deleteMany({ where }), // this person's devices stop getting push notifications
    // Joiner names are personal data too; the head count stays for the records.
    prisma.booking.updateMany({ where, data: { participantNames: [] } }),
    prisma.user.update({
      where: { id: s.id },
      data: {
        name: 'Deleted user',
        email: `deleted-${s.id}@deleted.invalid`,
        password: null,
        phone: null,
        emergencyContact: null,
        avatar: null,
        emailVerified: null,
        savedAdventureIds: [],
        emailNotifications: false,
      },
    }),
  ]);

  forgetAuthState(s.id);
  const response = NextResponse.json({ ok: true });
  clearSessionCookie(response);
  return response;
}
