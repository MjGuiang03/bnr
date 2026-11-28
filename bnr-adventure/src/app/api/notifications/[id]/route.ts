import { NextRequest, NextResponse } from 'next/server';
import { markNotificationAsRead } from '@/lib/db';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const success = await markNotificationAsRead(params.id);
    if (!success) {
      return NextResponse.json(
        { error: 'Notification not found' },
        { status: 404 }
      );
    }
    return NextResponse.json({ message: 'Marked as read' });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to update notification' },
      { status: 500 }
    );
  }
}
