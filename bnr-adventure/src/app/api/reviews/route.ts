import { NextRequest, NextResponse } from 'next/server';
import { getAllReviews, createReview } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const adventureId = searchParams.get('adventureId') || undefined;
    const reviews = await getAllReviews(adventureId);
    return NextResponse.json({ reviews });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { adventureId, adventureTitle, userId, userName, rating, comment, summitDate } = body;

    if (!adventureId || !rating || !comment) {
      return NextResponse.json(
        { error: 'Adventure, rating, and comment are required' },
        { status: 400 }
      );
    }

    const review = await createReview({
      adventureId,
      adventureTitle: adventureTitle || 'Expedition Trail',
      userId: userId || 'guest',
      userName: userName || 'Explorer',
      rating: Number(rating),
      comment,
      summitDate: summitDate || new Date().toISOString().split('T')[0],
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to submit review' },
      { status: 500 }
    );
  }
}
