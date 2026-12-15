import { NextRequest, NextResponse } from 'next/server';
import { updateVideo, deleteVideo } from '@/lib/db';
import { deleteR2Object, isR2Configured } from '@/lib/r2';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const updated = await updateVideo(params.id, body);
    if (!updated) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }
    return NextResponse.json({ video: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update video' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const removed = await deleteVideo(params.id);
    if (!removed) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }

    if (removed.r2Key && isR2Configured()) {
      try {
        await deleteR2Object(removed.r2Key);
      } catch (r2Err) {
        console.warn('R2 object cleanup failed:', r2Err);
      }
    }

    return NextResponse.json({ message: 'Video removed', video: removed });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete video' }, { status: 500 });
  }
}
