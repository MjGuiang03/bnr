import { NextRequest, NextResponse } from 'next/server';
import { getAllPaymentReceipts } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const receipts = await getAllPaymentReceipts();
    return NextResponse.json({ receipts });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch payment receipts' },
      { status: 500 }
    );
  }
}
