import { NextRequest, NextResponse } from 'next/server';
import { updatePaymentReceiptStatus, getPaymentReceiptById } from '@/lib/db';
import { PaymentReceiptStatus } from '@/types';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const receiptId = params.id;
    const body = await request.json();
    const { status, rejectionReason } = body;

    if (!status || !['verified', 'rejected'].includes(status)) {
      return NextResponse.json(
        { error: "Valid status ('verified' or 'rejected') is required" },
        { status: 400 }
      );
    }

    const updated = await updatePaymentReceiptStatus(
      receiptId,
      status as PaymentReceiptStatus,
      rejectionReason
    );

    if (!updated) {
      return NextResponse.json(
        { error: 'Payment receipt not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: `Receipt marked as ${status}`,
      receipt: updated,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update payment receipt status' },
      { status: 500 }
    );
  }
}
