import type { Prisma } from '../../../generated/prisma/client';

export const BOOKING_TTL_MS = 15 * 60 * 1000;
export const MAX_QTY_PER_TYPE = 10;
export const MAX_TICKETS_PER_BOOKING = 20;
export const MAX_PENDING_PER_EVENT = 3;
export const NUMBER_ATTEMPTS = 3;

export const BOOKING_EXPIRY_QUEUE = 'booking-expiry';
export const SWEEP_SCHEDULER_ID = 'booking-expiry-sweep';
export const SWEEP_EVERY_MS = 60_000;
export const OVERDUE_BATCH_SIZE = 100;

export enum BookingExpiryJob {
  EXPIRE = 'expire',
  SWEEP = 'sweep',
}

export const BOOKING_INCLUDE = {
  items: {
    include: { ticketType: { select: { name: true } } },
    orderBy: { id: 'asc' },
  },
} satisfies Prisma.BookingInclude;
