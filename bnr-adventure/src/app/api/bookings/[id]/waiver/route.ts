import { NextRequest, NextResponse } from 'next/server';
import { getWaiverByBookingId, submitWaiver, getBookingById } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const waiver = await getWaiverByBookingId(params.id);
    return NextResponse.json({ waiver });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch waiver' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bookingId = params.id;
    const body = await request.json();
    const {
      userId,
      participantName,
      emergencyContactName,
      emergencyContactPhone,
      relationship,
      medicalConditions,
      allergies,
    } = body;

    if (!participantName || !emergencyContactName || !emergencyContactPhone || !relationship) {
      return NextResponse.json(
        { error: 'Participant name, emergency contact name, phone, and relationship are required' },
        { status: 400 }
      );
    }

    const booking = await getBookingById(bookingId);
    if (!booking) {
      return NextResponse.json(
        { error: 'Booking not found' },
        { status: 404 }
      );
    }

    const waiver = await submitWaiver({
      bookingId,
      userId: userId || booking.userId,
      participantName,
      emergencyContactName,
      emergencyContactPhone,
      relationship,
      medicalConditions: medicalConditions || 'None',
      allergies: allergies || 'None',
    });

    return NextResponse.json({
      message: 'Safety & health waiver submitted successfully',
      waiver,
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to submit waiver' },
      { status: 500 }
    );
  }
}
