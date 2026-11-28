import { NextRequest, NextResponse } from 'next/server';
import { getAllDepartureBatches, createDepartureBatch } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const batches = await getAllDepartureBatches();
    return NextResponse.json({ batches });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch departure batches' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      adventureId,
      adventureTitle,
      departureDate,
      returnDate,
      coordinatorId,
      coordinatorName,
      maxCapacity,
      price,
      status,
    } = body;

    if (!adventureId || !departureDate || !returnDate || !coordinatorId) {
      return NextResponse.json(
        { error: 'Adventure, departure date, return date, and coordinator are required' },
        { status: 400 }
      );
    }

    const newBatch = await createDepartureBatch({
      adventureId,
      adventureTitle: adventureTitle || 'Expedition Route',
      departureDate,
      returnDate,
      coordinatorId,
      coordinatorName: coordinatorName || 'Assigned Guide',
      maxCapacity: Number(maxCapacity) || 14,
      price: Number(price) || 2500,
      status: status || 'open',
    });

    return NextResponse.json({
      message: 'Departure batch scheduled successfully',
      batch: newBatch,
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to schedule departure batch' },
      { status: 500 }
    );
  }
}
