import type { Payment, Prisma } from '../../../generated/prisma/client';
import type { PAYABLE_INCLUDE } from './payments.constants';

export type PayableBooking = Prisma.BookingGetPayload<{
  include: typeof PAYABLE_INCLUDE;
}>;

export interface Reservation {
  payment: Payment;
  booking: PayableBooking;
}

export type PaymentFailure =
  | 'NOT_FOUND'
  | 'NOT_PAYABLE'
  | 'EXPIRING'
  | 'TOO_MANY_ATTEMPTS'
  | 'ACCOUNT_INACTIVE';

export type PaymentResult<T> =
  { ok: true; value: T } | { ok: false; reason: PaymentFailure };

export type SettleOutcome =
  | { kind: 'UNKNOWN_PAYMENT' }
  | { kind: 'ALREADY_PROCESSED' }
  | { kind: 'AMOUNT_MISMATCH' }
  | { kind: 'CONFIRMED'; bookingId: string; issued: boolean }
  | {
      kind: 'NEEDS_REFUND';
      paymentId: string;
      reason: 'BOOKING_CLOSED' | 'DUPLICATE';
    };
