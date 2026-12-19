import { NextRequest, NextResponse } from 'next/server';
import { parseBody } from '@/backend/http/validate';
import { bookingRequestSchema } from '@/shared/validation';
import { tooMany, HOUR } from '@/backend/http/rateLimit';
import { createBooking, getAllBookings, getBookingsByUser, getAdventureById } from '@/backend/data';

// Browser-storage mode only: a trip the server does not know has no seat number, so use the admin form's maximum.
const FALLBACK_MAX_JOINERS = 100;
import { requireUser, deny } from '@/backend/auth/guards';
import { isStaff } from '@/backend/auth/session';
import { USE_DATABASE } from '@/shared/config/features';
import { bookingCreated } from '@/backend/services/notify';

export async function GET(request: NextRequest) {
  const s = await requireUser(request);
  if (s instanceof NextResponse) return s;
  const userId = new URL(request.url).searchParams.get('userId');
  try {
    if (!userId) {
      if (!isStaff(s)) return deny('Not allowed.');
      return NextResponse.json(await getAllBookings(), { headers: { 'Cache-Control': 'no-store' } });
    }
    if (userId !== s.id && !isStaff(s)) return deny('Not allowed.');
    return NextResponse.json(await getBookingsByUser(userId), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Get bookings error:', error);
    return NextResponse.json({ error: 'We couldn’t load bookings. Try again.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const s = await requireUser(request);
  if (s instanceof NextResponse) return s;
  const limited = await tooMany(
    [{ key: `booking:${s.id}`, limit: 20, windowSec: HOUR }],
    'Too many bookings in a short time. Try again later or contact support.'
  );
  if (limited) return limited;
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(bookingRequestSchema, body);
    if ('response' in parsed) return parsed.response;
    const { adventureId, participantNames, date, batchId, idempotencyKey } = parsed.data;
    // Browser-storage mode only (see below): the browser's copy of the trip.
    const adventureTitle = typeof body?.adventureTitle === 'string' ? body.adventureTitle.slice(0, 160) : '';
    const price = Number(body?.price);
    // The booking always belongs to the signed-in user; price is computed on the server.
    const adventure = await getAdventureById(adventureId);
    // Joiner limit = the seats the admin set on the trip (ADR-028). For a departure,
    // createBooking also checks the seats left on that departure.
    const maxJoiners = adventure?.maxParticipants || FALLBACK_MAX_JOINERS;
    if (participantNames.length > maxJoiners) {
      return NextResponse.json({ error: `Book up to ${maxJoiners} joiners at a time.` }, { status: 400 });
    }
    if (!adventure) {
      // Browser-storage mode: trips added after the server started live only in the browser,
      // so the server's in-memory copy doesn't know them. Accept the browser's trip details there.
      if (!USE_DATABASE && adventureTitle) {
        const booking = await createBooking(
          s.id, adventureId, String(adventureTitle), participantNames.map(String), String(date || ''),
          Number(price) > 0 ? Number(price) : undefined, batchId || undefined
        );
        return NextResponse.json(booking, { status: 201 });
      }
      return NextResponse.json({ error: 'This adventure is no longer available.' }, { status: 404 });
    }
    const booking = await createBooking(
      s.id, adventureId, adventure.title, participantNames.map(String), String(date || ''), undefined, batchId || undefined, idempotencyKey
    );
    await bookingCreated(booking, s.name); // A repeated submit returns the same booking; its notice is sent once.
    return NextResponse.json(booking, { status: 201 });
  } catch (error: any) {
    const known = error?.message && !String(error?.name || '').startsWith('Prisma');
    console.error('Create booking error:', error);
    return NextResponse.json({ error: known ? error.message : 'We couldn’t create your booking. Try again.' }, { status: known ? 409 : 500 });
  }
}
