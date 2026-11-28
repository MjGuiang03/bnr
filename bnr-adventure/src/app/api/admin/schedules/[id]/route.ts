import { NextRequest, NextResponse } from 'next/server';
import { updateDepartureBatch, deleteDepartureBatch, getDepartureBatchById } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const batch = await getDepartureBatchById(params.id);
    if (!batch) {
      return NextResponse.json({ error: 'Batch not found' }, { status: 404 });
    }
    return NextResponse.json({ batch });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch batch' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const batchId = params.id;
    const body = await request.json();
    const updated = await updateDepartureBatch(batchId, body);

    if (!updated) {
      return NextResponse.json({ error: 'Batch not found' }, { status: 404 });
    }

    return NextResponse.json({
      message: 'Batch updated successfully',
      batch: updated,
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update batch' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const success = await deleteDepartureBatch(params.id);
    if (!success) {
      return NextResponse.json({ error: 'Batch not found' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Batch deleted successfully' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete batch' }, { status: 500 });
  }
}
