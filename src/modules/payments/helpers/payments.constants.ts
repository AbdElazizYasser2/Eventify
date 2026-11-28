import type { Prisma } from '../../../generated/prisma/client';

export const PAYMENT_PROVIDER = 'paymob';
export const MAX_PAYMENT_ATTEMPTS = 3;
export const MIN_REMAINING_MS = 60_000;
export const GATEWAY_ERROR_REASON = 'GATEWAY_ERROR';

export const PAYMENT_REFUND_QUEUE = 'payment-refund';
export const REFUND_SWEEP_ID = 'payment-refund-sweep';
export const REFUND_SWEEP_EVERY_MS = 5 * 60_000;
export const REFUND_BATCH_SIZE = 50;

export enum PaymentRefundJob {
  REFUND = 'refund',
  SWEEP = 'sweep',
}

export const PAYABLE_INCLUDE = {
  items: {
    include: { ticketType: { select: { name: true } } },
    orderBy: { id: 'asc' },
  },
  user: {
    select: {
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      status: true,
    },
  },
} satisfies Prisma.BookingInclude;
