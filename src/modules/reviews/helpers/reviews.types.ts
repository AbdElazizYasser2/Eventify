import type { Prisma } from '../../../generated/prisma/client';
import type { REVIEW_INCLUDE } from './reviews.constants';

export type ReviewWithUser = Prisma.ReviewGetPayload<{
  include: typeof REVIEW_INCLUDE;
}>;

export type ReviewBlock =
  | 'ACCOUNT_INACTIVE'
  | 'EVENT_UNAVAILABLE'
  | 'EVENT_NOT_ENDED'
  | 'WINDOW_CLOSED'
  | 'NOT_ATTENDED';
