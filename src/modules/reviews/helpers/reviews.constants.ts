import type { Prisma } from '../../../generated/prisma/client';

export const REVIEW_WINDOW_MS = 90 * 24 * 60 * 60 * 1000;
export const RATINGS = [1, 2, 3, 4, 5] as const;

export const REVIEW_INCLUDE = {
  user: { select: { firstName: true, lastName: true } },
} satisfies Prisma.ReviewInclude;
