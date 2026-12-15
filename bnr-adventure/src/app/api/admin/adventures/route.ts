import { NextRequest, NextResponse } from 'next/server';
import { getAllAdventures, createAdventure as dbCreateAdventure } from '@/lib/db';
import { cacheHeaders } from '@/lib/cache';

// GET: List all adventures (for admin)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('active') !== 'false';
    const adventures = await getAllAdventures(activeOnly);
    return NextResponse.json(adventures, {
      headers: cacheHeaders(30, 60, 'private'),
    });
  } catch (error) {
    console.error('Get adventures error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch adventures' },
      { status: 500 }
    );
  }
}

// POST: Create adventure
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const adventure = await dbCreateAdventure(body, 'coord-1'); // Simplified coordinator ID
    return NextResponse.json(adventure, { status: 201 });
  } catch (error) {
    console.error('Create adventure error:', error);
    return NextResponse.json(
      { error: 'Failed to create adventure' },
      { status: 500 }
    );
  }
}