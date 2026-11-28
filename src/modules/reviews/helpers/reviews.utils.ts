import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ReviewMessages } from '../../../common/constants/messages.constant';
import { RATINGS } from './reviews.constants';
import type { ReviewBlock, ReviewWithUser } from './reviews.types';

function reviewerName(firstName: string, lastName: string): string {
  const initial = [...lastName.trim()][0];

  return initial ? `${firstName} ${initial}.` : firstName;
}

export function toPublicView(review: ReviewWithUser) {
  return {
    id: review.id,
    eventId: review.eventId,
    rating: review.rating,
    comment: review.comment,
    reviewerName: reviewerName(review.user.firstName, review.user.lastName),
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
}

export function toManagedView(review: ReviewWithUser) {
  return {
    ...toPublicView(review),
    userId: review.userId,
    isVisible: review.isVisible,
  };
}

export function buildSummary(counts: Map<number, number>) {
  let totalReviews = 0;
  let sum = 0;

  const ratingCounts = RATINGS.map((rating) => {
    const count = counts.get(rating) ?? 0;
    totalReviews += count;
    sum += rating * count;

    return { rating, count };
  });

  return {
    averageRating:
      totalReviews > 0 ? Math.round((sum / totalReviews) * 10) / 10 : null,
    totalReviews,
    ratingCounts,
  };
}

export function throwForBlock(block: ReviewBlock): never {
  switch (block) {
    case 'ACCOUNT_INACTIVE':
      throw new ForbiddenException(ReviewMessages.ACCOUNT_INACTIVE);
    case 'EVENT_UNAVAILABLE':
      throw new NotFoundException(ReviewMessages.EVENT_UNAVAILABLE);
    case 'EVENT_NOT_ENDED':
      throw new BadRequestException(ReviewMessages.EVENT_NOT_ENDED);
    case 'WINDOW_CLOSED':
      throw new BadRequestException(ReviewMessages.WINDOW_CLOSED);
    case 'NOT_ATTENDED':
      throw new ForbiddenException(ReviewMessages.NOT_ATTENDED);
  }
}
