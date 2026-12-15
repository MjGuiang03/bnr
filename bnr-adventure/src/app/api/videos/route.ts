import { NextRequest, NextResponse } from 'next/server';
import { getAllVideos, createVideo } from '@/lib/db';
import { cacheHeaders } from '@/lib/cache';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const placement = searchParams.get('placement') as 'landing' | 'adventure' | null;
    const adventureId = searchParams.get('adventureId') || undefined;
    const activeOnly = searchParams.get('activeOnly') === 'true';

    const videos = await getAllVideos({
      placement: placement || undefined,
      adventureId,
      activeOnly,
    });

    return NextResponse.json(
      { videos },
      { headers: cacheHeaders(60, 120) }
    );
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, videoUrl, r2Key, placement, adventureId, adventureTitle, active } = body;

    if (!title || !videoUrl) {
      return NextResponse.json(
        { error: 'title and videoUrl are required' },
        { status: 400 }
      );
    }

    const video = await createVideo({
      title,
      videoUrl,
      r2Key: r2Key || undefined,
      placement: placement === 'adventure' ? 'adventure' : 'landing',
      adventureId: placement === 'adventure' ? adventureId : undefined,
      adventureTitle: placement === 'adventure' ? adventureTitle : undefined,
      active: active !== false,
    });

    return NextResponse.json({ video }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create video' }, { status: 500 });
  }
}
