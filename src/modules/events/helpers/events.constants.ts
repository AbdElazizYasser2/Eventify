import type { Prisma } from '../../../generated/prisma/client';

export const SLUG_ATTEMPTS = 3;

export const UPCOMING_ORDER: Prisma.EventOrderByWithRelationInput[] = [
  { startDate: 'asc' },
  { id: 'asc' },
];

export const RECENT_ORDER: Prisma.EventOrderByWithRelationInput[] = [
  { createdAt: 'desc' },
  { id: 'asc' },
];

export const NON_NULLABLE_FIELDS = [
  'categoryId',
  'venueId',
  'title',
  'description',
  'images',
  'startDate',
  'endDate',
  'timezone',
  'visibility',
] as const;

export const PUBLISHED_EDITABLE_FIELDS = new Set([
  'description',
  'summary',
  'coverImage',
  'images',
]);
