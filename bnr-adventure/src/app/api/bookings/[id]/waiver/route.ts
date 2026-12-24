import { NextRequest, NextResponse } from 'next/server';
import { parseBody } from '@/backend/http/validate';
import { waiverSchema } from '@/shared/validation';
import { getWaiverByBookingId, submitWaiver } from '@/backend/data';
import { waiverSigned } from '@/backend/services/notify';
import { requireOwnBooking } from '@/backend/auth/guards';

export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const r = await requireOwnBooking(request, params.id);
  if ('error' in r) return r.error;
  return NextResponse.json({ waiver: await getWaiverByBookingId(params.id) });
}

export async function POST(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const r = await requireOwnBooking(request, params.id);
  if ('error' in r) return r.error;
  try {
    const parsed = parseBody(waiverSchema, await request.json().catch(() => ({})));
    if ('response' in parsed) return parsed.response;
    const { participantName, emergencyContactName, emergencyContactPhone, relationship, medicalConditions, allergies } = parsed.data;
    const waiver = await submitWaiver({
      bookingId: params.id,
      userId: r.booking.userId,
      participantName,
      emergencyContactName,
      emergencyContactPhone,
      relationship,
      medicalConditions: medicalConditions || 'None',
      allergies: allergies || 'None',
    });
    await waiverSigned(r.booking);
    return NextResponse.json({ message: 'Waiver saved', waiver }, { status: 201 });
  } catch (error) {
    console.error('Waiver error:', error);
    return NextResponse.json({ error: 'We couldn’t save your waiver. Try again.' }, { status: 500 });
  }
}
