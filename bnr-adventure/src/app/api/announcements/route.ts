import { NextRequest, NextResponse } from 'next/server';
import { getAllAnnouncements, createAnnouncement } from '@/lib/db';
import { cacheHeaders } from '@/lib/cache';

export async function GET() {
  try {
    const announcements = await getAllAnnouncements();
    return NextResponse.json(announcements, {
      headers: cacheHeaders(30, 60),
    });
  } catch (error) {
    console.error('Get announcements error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch announcements' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, content, targetRole, priority } = body;

    if (!title || !content) {
      return NextResponse.json(
        { error: 'Title and content are required' },
        { status: 400 }
      );
    }

    const anno = await createAnnouncement(
      title,
      content,
      targetRole || 'all',
      priority || 'medium'
    );

    return NextResponse.json(anno, { status: 201 });
  } catch (error) {
    console.error('Create announcement error:', error);
    return NextResponse.json(
      { error: 'Failed to create announcement' },
      { status: 500 }
    );
  }
}
