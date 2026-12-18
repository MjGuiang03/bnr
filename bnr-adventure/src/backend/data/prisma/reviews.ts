// Reviews
import { prisma } from '@/backend/db/prisma';
import type { Review } from '@/shared/types';
import { out, outAll } from './shared';

export async function getAllReviews(adventureId?: string): Promise<Review[]> {
  return outAll<Review>(
    await prisma.review.findMany({ where: adventureId ? { adventureId } : undefined, orderBy: { createdAt: 'desc' } })
  );
}

export async function createReview(reviewData: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
  const rating = Math.min(5, Math.max(1, Math.round(Number(reviewData.rating) || 5)));
  return out<Review>(
    await prisma.review.create({
      data: {
        bookingId: reviewData.bookingId,
        adventureId: reviewData.adventureId,
        adventureTitle: reviewData.adventureTitle,
        userId: reviewData.userId,
        userName: reviewData.userName,
        rating,
        comment: reviewData.comment,
        summitDate: reviewData.summitDate,
      },
    })
  );
}
