import { NextRequest, NextResponse } from 'next/server';
import { updateBookingStatus } from '@/backend/data';
import { requireOwnBooking, deny } from '@/backend/auth/guards';
import { isStaff } from '@/backend/auth/session';
import { bookingStatusChanged } from '@/backend/services/notify';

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
  if (await updateBookingStatus(params.id, status)) await bookingStatusChanged(r.booking, status, r.session);
  return NextResponse.json({ success: true });
}
