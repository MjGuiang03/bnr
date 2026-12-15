import { NextRequest, NextResponse } from 'next/server';
import { getAllNotifications, createNotification } from '@/lib/db';
import { cacheHeaders } from '@/lib/cache';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || undefined;
    const notifications = await getAllNotifications(userId);
    return NextResponse.json(
      { notifications },
      { headers: cacheHeaders(15, 30, 'private') }
    );
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch notifications' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, title, message, type, linkUrl } = body;

    if (!title || !message || !type) {
      return NextResponse.json(
        { error: 'Title, message, and type are required' },
        { status: 400 }
      );
    }

    const newNotif = await createNotification({
      userId: userId || 'all',
      title,
      message,
      type,
      linkUrl,
    });

    return NextResponse.json({ notification: newNotif }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create notification' },
      { status: 500 }
    );
  }
}
