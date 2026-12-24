import { NextRequest, NextResponse } from 'next/server';
import { parseBody } from '@/backend/http/validate';
import { reviewSchema } from '@/shared/validation';
import { tooMany, HOUR } from '@/backend/http/rateLimit';
import { getAllReviews, createReview, getBookingById } from '@/backend/data';
import { reviewPosted } from '@/backend/services/notify';
import { requireUser, requireAdmin } from '@/backend/auth/guards';

// Reviews are private feedback for the BNR team, so only admins can list them.
export async function GET(request: NextRequest) {
  const s = await requireAdmin(request);
  if (s instanceof NextResponse) return s;
  const adventureId = new URL(request.url).searchParams.get('adventureId') || undefined;
  return NextResponse.json({ reviews: await getAllReviews(adventureId) }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  const s = await requireUser(request);
  if (s instanceof NextResponse) return s;
  const limited = await tooMany([{ key: `review:${s.id}`, limit: 10, windowSec: HOUR }]);
  if (limited) return limited;
  try {
    const parsed = parseBody(reviewSchema, await request.json().catch(() => ({})));
    if ('response' in parsed) return parsed.response;
    const { bookingId, adventureId, adventureTitle, rating, comment, summitDate } = parsed.data;
    const b = await getBookingById(bookingId);
    if (!b || b.userId !== s.id) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
    const review = await createReview({
      bookingId,
      adventureId,
      adventureTitle: adventureTitle || 'Expedition',
      userId: s.id,
      userName: s.name,
      rating,
      comment,
      summitDate: summitDate || new Date().toISOString().split('T')[0],
    });
    await reviewPosted(review);
    return NextResponse.json({ review }, { status: 201 });
  } catch (error: any) {
    // createReview throws rule messages (trip not over, already reviewed) that are safe to show.
    const known = error?.message && !String(error?.name || '').startsWith('Prisma');
    if (known) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error('Review error:', error);
    return NextResponse.json({ error: 'We couldn’t save your review. Try again.' }, { status: 500 });
  }
}
