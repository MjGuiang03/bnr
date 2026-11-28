import { NextRequest, NextResponse } from 'next/server';
import { getPaymentReceiptsByBookingId, createPaymentReceipt, getBookingById } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const bookingId = params.id;
    const receipts = await getPaymentReceiptsByBookingId(bookingId);
    return NextResponse.json({ receipts });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch payment receipts' },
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
    const { userId, adventureTitle, amount, paymentMethod, referenceNumber, receiptUrl, notes } = body;

    if (!amount || !paymentMethod || !referenceNumber) {
      return NextResponse.json(
        { error: 'Amount, payment method, and reference number are required' },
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

    const newReceipt = await createPaymentReceipt({
      bookingId,
      userId: userId || booking.userId,
      adventureTitle: adventureTitle || booking.adventureTitle,
      amount: Number(amount),
      paymentMethod,
      referenceNumber,
      receiptUrl: receiptUrl || 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&fit=crop',
      notes: notes || '',
    });

    return NextResponse.json({
      message: 'Payment receipt submitted successfully',
      receipt: newReceipt,
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to submit payment receipt' },
      { status: 500 }
    );
  }
}
