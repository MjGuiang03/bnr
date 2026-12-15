import { NextRequest, NextResponse } from 'next/server';
import { getAllAdventures } from '@/lib/db';
import { cacheHeaders } from '@/lib/cache';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('active') !== 'false';

    const adventures = await getAllAdventures(activeOnly);
    return NextResponse.json(adventures, {
      headers: cacheHeaders(60, 120),
    });
  } catch (error) {
    console.error('Get adventures error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch adventures' },
      { status: 500 }
    );
  }
}