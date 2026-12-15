import { NextRequest, NextResponse } from 'next/server';
import { getAdventureById } from '@/lib/db';
import { cacheHeaders } from '@/lib/cache';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const adventure = await getAdventureById(params.id);

    if (!adventure) {
      return NextResponse.json(
        { error: 'Adventure not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(adventure, {
      headers: cacheHeaders(60, 120),
    });
  } catch (error) {
    console.error('Get adventure error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch adventure' },
      { status: 500 }
    );
  }
}