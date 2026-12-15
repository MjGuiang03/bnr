import { NextRequest, NextResponse } from 'next/server';
import { getAllPaymentReceipts } from '@/lib/db';
import { cacheHeaders } from '@/lib/cache';

export async function GET(request: NextRequest) {
  try {
    const receipts = await getAllPaymentReceipts();
    return NextResponse.json(
      { receipts },
      { headers: cacheHeaders(15, 30, 'private') }
    );
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch payment receipts' },
      { status: 500 }
    );
  }
}
