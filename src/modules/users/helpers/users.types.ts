import type { Prisma } from '../../../generated/prisma/client';
import type { USER_SELECT } from './users.constants';

export type UserRecord = Prisma.UserGetPayload<{ select: typeof USER_SELECT }>;

export type DeleteOutcome =
  'DELETED' | 'NOT_FOUND' | 'HAS_BOOKINGS' | 'HAS_EVENTS';
