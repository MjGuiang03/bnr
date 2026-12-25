import { NextRequest, NextResponse } from 'next/server';
import { updateBookingStatus } from '@/backend/data';
import { requireOwnBooking, deny } from '@/backend/auth/guards';
import { isStaff } from '@/backend/auth/session';
import { bookingStatusChanged } from '@/backend/services/notify';
import { invalidate } from '@/backend/data/cached';

export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const r = await requireOwnBooking(request, params.id);
  if ('error' in r) return r.error;
  return NextResponse.json(r.booking, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PUT(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const r = await requireOwnBooking(request, params.id);
  if ('error' in r) return r.error;
  const { status } = await request.json().catch(() => ({}));
  if (!['confirmed', 'pending', 'completed', 'cancelled'].includes(status)) return deny('Unknown status.', 400);
  if (!isStaff(r.session) && status !== 'cancelled') return deny('Not allowed.');
  if (!isStaff(r.session) && r.booking.paymentStatus === 'verified') {
    return deny('Paid bookings are cancelled through support so we can arrange a refund or transfer.');
  }
  try {
    if (await updateBookingStatus(params.id, status)) {
      invalidate('departures'); // cancelling gives seats back; confirming can take them
      await bookingStatusChanged(r.booking, status, r.session);
    }
  } catch (error: any) {
    // Messages thrown on purpose (not enough seats to reactivate) are safe to show; database errors are not.
    const known = error?.message && !String(error?.name || '').startsWith('Prisma');
    if (!known) console.error('Booking status change failed:', error);
    return NextResponse.json(
      { error: known ? error.message : 'We couldn’t change the booking. Try again.' },
      { status: known ? 409 : 500 }
    );
  }
  return NextResponse.json({ success: true });
}
