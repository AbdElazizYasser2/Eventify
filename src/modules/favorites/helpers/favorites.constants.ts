import type { Prisma } from '../../../generated/prisma/client';
import {
  EventStatus,
  EventVisibility,
  OrganizerStatus,
} from '../../../generated/prisma/enums';

export const MAX_FAVORITES = 500;
export const MAX_BATCH_CHECK = 100;

export const VISIBLE_EVENT = {
  deletedAt: null,
  status: {
    in: [EventStatus.PUBLISHED, EventStatus.CANCELLED, EventStatus.COMPLETED],
  },
  visibility: { in: [EventVisibility.PUBLIC, EventVisibility.UNLISTED] },
  organizer: { is: { status: OrganizerStatus.APPROVED } },
} satisfies Prisma.EventWhereInput;
