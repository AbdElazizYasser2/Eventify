import type { Prisma } from '../../../generated/prisma/client';
import type { BOOKING_INCLUDE } from './bookings.constants';

export type BookingWithItems = Prisma.BookingGetPayload<{
  include: typeof BOOKING_INCLUDE;
}>;

export type BookingFailure =
  | 'EVENT_UNAVAILABLE'
  | 'EVENT_ENDED'
  | 'REGISTRATION_CLOSED'
  | 'OWN_EVENT'
  | 'TICKET_TYPE_INVALID'
  | 'NOT_ON_SALE'
  | 'SOLD_OUT'
  | 'TOO_MANY_PENDING'
  | 'NOT_FOUND'
  | 'NOT_PENDING';

export type BookingResult<T> =
  { ok: true; value: T } | { ok: false; reason: BookingFailure };

export class BookingAbort extends Error {
  constructor(readonly reason: BookingFailure) {
    super(reason);
  }
}

export interface BookingLine {
  ticketTypeId: string;
  quantity: number;
}
