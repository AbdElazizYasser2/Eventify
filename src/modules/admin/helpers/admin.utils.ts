import type { Prisma } from '../../../generated/prisma/client';
import type { StatusCount } from './admin.types';

export function toStatusCounts(
  allStatuses: readonly string[],
  rows: StatusCount[],
) {
  const counts = new Map(rows.map((row) => [row.status, row.count]));

  return allStatuses.map((status) => ({
    status,
    count: counts.get(status) ?? 0,
  }));
}

export function decimalToNumber(value: Prisma.Decimal | null | undefined) {
  return value ? value.toNumber() : 0;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function toAdminPaymentView(
  payment: Prisma.PaymentGetPayload<{
    include: { booking: { select: { bookingNumber: true; userId: true } } };
  }>,
) {
  return {
    id: payment.id,
    bookingId: payment.bookingId,
    bookingNumber: payment.booking.bookingNumber,
    userId: payment.booking.userId,
    provider: payment.provider,
    transactionId: payment.transactionId,
    paymentMethod: payment.paymentMethod,
    status: payment.status,
    amount: Number(payment.amount),
    currency: payment.currency,
    paidAt: payment.paidAt,
    failedAt: payment.failedAt,
    refundedAt: payment.refundedAt,
    failureReason: payment.failureReason,
    createdAt: payment.createdAt,
  };
}

export function toAdminBookingView(
  booking: Prisma.BookingGetPayload<{
    include: {
      user: { select: { email: true } };
      event: { select: { title: true } };
      _count: { select: { items: true } };
    };
  }>,
) {
  return {
    id: booking.id,
    userId: booking.userId,
    userEmail: booking.user.email,
    eventId: booking.eventId,
    eventTitle: booking.event.title,
    bookingNumber: booking.bookingNumber,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    totalAmount: Number(booking.totalAmount),
    currency: booking.currency,
    itemsCount: booking._count.items,
    expiresAt: booking.expiresAt,
    confirmedAt: booking.confirmedAt,
    cancelledAt: booking.cancelledAt,
    createdAt: booking.createdAt,
  };
}
