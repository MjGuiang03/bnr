import { NextRequest, NextResponse } from 'next/server';
import { createBooking, getAllBookings, getBookingsByUser, getUserById } from '@/lib/db';
import { cacheHeaders } from '@/lib/cache';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    let bookings;
    if (userId) {
      bookings = await getBookingsByUser(userId);
    } else {
      bookings = await getAllBookings();
    }

    return NextResponse.json(bookings, {
      headers: cacheHeaders(15, 30, 'private'),
    });
  } catch (error) {
    console.error('Get bookings error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch bookings' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, adventureId, adventureTitle, participantNames, date, price } = body;

    if (!userId || !adventureId || !participantNames || !date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const user = await getUserById(userId);
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const booking = await createBooking(
      userId,
      adventureId,
      adventureTitle,
      participantNames,
      date,
      price
    );

    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    console.error('Create booking error:', error);
    return NextResponse.json(
      { error: 'Failed to create booking' },
      { status: 500 }
    );
  }
}
