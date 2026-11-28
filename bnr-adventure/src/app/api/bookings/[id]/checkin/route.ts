import { NextRequest, NextResponse } from 'next/server';
import { toggleBookingCheckIn } from '@/lib/db';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bookingId = params.id;
    const body = await request.json();
    const { checkedIn } = body;

    const success = await toggleBookingCheckIn(bookingId, Boolean(checkedIn));
    if (!success) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: `Participant check-in status updated to ${checkedIn ? 'Checked In' : 'Pending'}`,
      checkedIn: Boolean(checkedIn),
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update check-in status' },
      { status: 500 }
    );
  }
}
