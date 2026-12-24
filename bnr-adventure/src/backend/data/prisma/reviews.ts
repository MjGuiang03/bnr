// Reviews (private feedback: only admins read them, and each traveler reads their own)
import { prisma } from '@/backend/db/prisma';
import type { Review } from '@/shared/types';
import { tripIsOver } from '@/shared/lib/reviewRules';
import { tripDay } from '@/shared/lib/tripDate';
import { out, outAll } from './shared';
import { isUniqueViolation } from './bookings';

export async function getAllReviews(adventureId?: string): Promise<Review[]> {
  return outAll<Review>(
    await prisma.review.findMany({ where: adventureId ? { adventureId } : undefined, orderBy: { createdAt: 'desc' } })
  );
}

const ALREADY_REVIEWED = 'You already reviewed this trip. Thanks for your feedback!';

/**
 * Saves a review after checking the rules, so every path (RPC and REST) gets the same ones:
 * it needs the reviewer's own booking, the trip must be over, and each booking gets one review.
 * The trip name and date come from the booking, not from the browser.
 * Rule messages are thrown as plain errors, which the API shows to the traveler.
 */
export async function createReview(reviewData: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
  if (!reviewData.bookingId) throw new Error('Choose the trip you want to review from My Bookings.');
  const booking = await prisma.booking.findUnique({ where: { id: reviewData.bookingId } });
  if (!booking || booking.userId !== reviewData.userId) throw new Error('You can only review your own trips.');
  if (!tripIsOver(booking)) throw new Error('You can review this trip once it is over.');
  if (await prisma.review.findFirst({ where: { bookingId: booking.id }, select: { id: true } })) {
    throw new Error(ALREADY_REVIEWED);
  }

  const rating = Math.min(5, Math.max(1, Math.round(Number(reviewData.rating) || 5)));
  try {
    return out<Review>(
      await prisma.review.create({
        data: {
          bookingId: booking.id,
          adventureId: booking.adventureId,
          adventureTitle: booking.adventureTitle,
          userId: reviewData.userId,
          userName: reviewData.userName,
          rating,
          comment: reviewData.comment,
          summitDate: tripDay(booking.date),
        },
      })
    );
  } catch (err) {
    // Two submits at once: the unique key on Review.bookingId lets only one through.
    if (isUniqueViolation(err)) throw new Error(ALREADY_REVIEWED);
    throw err;
  }
}
