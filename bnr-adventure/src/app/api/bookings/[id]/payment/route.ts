import { NextRequest, NextResponse } from 'next/server';
import { parseBody } from '@/backend/http/validate';
import { paymentSchema } from '@/shared/validation';
import { tooMany, HOUR } from '@/backend/http/rateLimit';
import { getPaymentReceiptsByBookingId, createPaymentReceipt } from '@/backend/data';
import { requireOwnBooking } from '@/backend/auth/guards';
import { resolveReceiptUpload } from '@/backend/services/receipts';
import { receiptSubmitted } from '@/backend/services/notify';
import { invalidate } from '@/backend/data/cached';


export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const r = await requireOwnBooking(request, params.id);
  if ('error' in r) return r.error;
  return NextResponse.json({ receipts: await getPaymentReceiptsByBookingId(params.id) });
}

export async function POST(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const r = await requireOwnBooking(request, params.id);
  if ('error' in r) return r.error;
  const limited = await tooMany(
    [{ key: `payment:${r.session.id}`, limit: 10, windowSec: HOUR }],
    'Too many payment submissions. Try again later or contact support.'
  );
  if (limited) return limited;
  try {
    const body = await request.json().catch(() => ({}));
    const parsed = parseBody(paymentSchema, body);
    if ('response' in parsed) return parsed.response;
    const { amount: value, paymentMethod, referenceNumber, notes, idempotencyKey } = parsed.data;
    const { receiptUrl, r2Key } = body ?? {};
    if (r.booking.price && value > r.booking.price) {
      const error = `The amount can’t be more than the booking total of ₱${r.booking.price.toLocaleString()}.`;
      return NextResponse.json({ error, fields: { amount: error } }, { status: 400 });
    }
    const stored = resolveReceiptUpload({ receiptUrl, r2Key }, r.session.id);
    if ('error' in stored) {
      return NextResponse.json({ error: stored.error }, { status: 400 });
    }
    if (r.booking.paymentStatus === 'verified') {
      return NextResponse.json({ error: 'This booking is already paid.' }, { status: 409 });
    }
    const receipt = await createPaymentReceipt({
      bookingId: params.id,
      userId: r.booking.userId,
      adventureTitle: r.booking.adventureTitle,
      amount: value,
      paymentMethod,
      referenceNumber: referenceNumber.replace(/\s/g, ''),
      receiptUrl: stored.receiptUrl,
      r2Key: stored.r2Key,
      notes: notes || undefined,
      idempotencyKey,
    });
    invalidate('departures'); // sending a receipt takes the booking's seats (ADR-029)
    await receiptSubmitted(receipt, r.session.name); // A repeated submit returns the same receipt; its notice is sent once.
    return NextResponse.json({ message: 'Payment receipt submitted', receipt }, { status: 201 });
  } catch (error: any) {
    // Messages thrown on purpose (departure full or closed) are safe to show; database errors are not.
    const known = error?.message && !String(error?.name || '').startsWith('Prisma');
    console.error('Submit receipt error:', error);
    return NextResponse.json(
      { error: known ? error.message : 'We couldn’t submit your receipt. Try again.' },
      { status: known ? 409 : 500 }
    );
  }
}
