import { NextRequest, NextResponse } from 'next/server';
import { requireUser } from '@/backend/auth/guards';
import { tooMany, HOUR } from '@/backend/http/rateLimit';
import { prisma } from '@/backend/db/prisma';
import { USE_DATABASE } from '@/shared/config/features';

// Right of access and data portability (RA 10173): everything stored about the signed-in user, as JSON.
export async function GET(request: NextRequest) {
  const s = await requireUser(request);
  if (s instanceof NextResponse) return s;
  if (!USE_DATABASE) return NextResponse.json({ error: 'Data download is not available in demo mode.' }, { status: 400 });
  const limited = await tooMany([{ key: `export:${s.id}`, limit: 5, windowSec: HOUR }]);
  if (limited) return limited;

  const where = { userId: s.id };
  const [user, bookings, payments, waivers, reviews, supportTickets, notifications, devices] = await Promise.all([
    prisma.user.findUnique({
      where: { id: s.id },
      select: { id: true, name: true, email: true, phone: true, emergencyContact: true, role: true, emailVerified: true, avatar: true, savedAdventureIds: true, emailNotifications: true, bookingUpdates: true, createdAt: true, updatedAt: true },
    }),
    prisma.booking.findMany({ where, omit: { idempotencyKey: true } }),
    prisma.paymentReceipt.findMany({ where, omit: { idempotencyKey: true, r2Key: true } }),
    prisma.bookingWaiver.findMany({ where }),
    prisma.review.findMany({ where }),
    prisma.supportTicket.findMany({ where }),
    prisma.notification.findMany({ where }),
    prisma.pushSubscription.findMany({ where, select: { endpoint: true, createdAt: true, updatedAt: true } }),
  ]);
  if (!user) return NextResponse.json({ error: 'Account not found.' }, { status: 404 });

  // Devices with push notifications on: only the push service's host, not the device's private address.
  const pushDevices = devices.map((d) => ({ pushService: new URL(d.endpoint).host, addedAt: d.createdAt, lastSavedAt: d.updatedAt }));
  const body = JSON.stringify({ exportedAt: new Date().toISOString(), user, bookings, payments, waivers, reviews, supportTickets, notifications, pushDevices }, null, 2);
  return new NextResponse(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="biyahe-ni-ray-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
