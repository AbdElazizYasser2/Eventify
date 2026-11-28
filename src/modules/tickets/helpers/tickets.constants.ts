import type { Prisma } from '../../../generated/prisma/client';

export const CHECKIN_OPENS_BEFORE_MS = 2 * 60 * 60 * 1000;

export const TICKET_INCLUDE = {
  event: {
    select: { title: true, startDate: true, endDate: true, timezone: true },
  },
  bookingItem: {
    select: {
      ticketType: { select: { name: true } },
      booking: { select: { id: true, bookingNumber: true } },
    },
  },
} satisfies Prisma.TicketInclude;
