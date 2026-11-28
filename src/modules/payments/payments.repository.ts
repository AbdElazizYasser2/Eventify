import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import {
  BookingStatus,
  PaymentMethod,
  PaymentStatus,
  TransactionStatus,
  UserStatus,
} from '../../generated/prisma/enums';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { BookingsService } from '../bookings/bookings.service';
import {
  GATEWAY_ERROR_REASON,
  MAX_PAYMENT_ATTEMPTS,
  MIN_REMAINING_MS,
  PAYABLE_INCLUDE,
  PAYMENT_PROVIDER,
} from './helpers/payments.constants';
import type {
  PaymentFailure,
  PaymentResult,
  Reservation,
  SettleOutcome,
} from './helpers/payments.types';

const TX_OPTIONS = { timeout: 10_000 };

function ok<T>(value: T): PaymentResult<T> {
  return { ok: true, value };
}

function fail<T>(reason: PaymentFailure): PaymentResult<T> {
  return { ok: false, reason };
}

@Injectable()
export class PaymentsRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bookings: BookingsService,
  ) {}

  findForBooking(userId: string, bookingId: string) {
    return this.prisma.payment.findMany({
      where: { bookingId, booking: { userId } },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  findRefundable(paymentId: string) {
    return this.prisma.payment.findFirst({
      where: {
        id: paymentId,
        status: TransactionStatus.SUCCESS,
        transactionId: { not: null },
      },
      include: { booking: { select: { userId: true, bookingNumber: true } } },
    });
  }

  async findNeedingRefund(limit: number): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT p.id
      FROM payments p
      JOIN bookings b ON b.id = p."bookingId"
      WHERE p.status = 'SUCCESS'
        AND p."transactionId" IS NOT NULL
        AND (
          b.status IN ('CANCELLED', 'EXPIRED')
          OR EXISTS (
            SELECT 1 FROM payments o
            WHERE o."bookingId" = p."bookingId"
              AND o.status = 'SUCCESS'
              AND o.id <> p.id
              AND (o."paidAt" < p."paidAt"
                   OR (o."paidAt" = p."paidAt" AND o.id < p.id))
          )
        )
      ORDER BY p."paidAt" ASC
      LIMIT ${limit}`;

    return rows.map((row) => row.id);
  }

  reserveAttempt(
    userId: string,
    bookingId: string,
  ): Promise<PaymentResult<Reservation>> {
    return this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM bookings
        WHERE id = ${bookingId}::uuid AND "userId" = ${userId}::uuid
        FOR UPDATE`;

      if (locked.length === 0) {
        return fail('NOT_FOUND');
      }

      const booking = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: PAYABLE_INCLUDE,
      });

      if (booking.user.status !== UserStatus.ACTIVE) {
        return fail('ACCOUNT_INACTIVE');
      }

      if (
        booking.status !== BookingStatus.PENDING ||
        booking.paymentStatus !== PaymentStatus.UNPAID
      ) {
        return fail('NOT_PAYABLE');
      }

      if (
        !booking.expiresAt ||
        booking.expiresAt.getTime() - Date.now() < MIN_REMAINING_MS
      ) {
        return fail('EXPIRING');
      }

      const attempts = await tx.payment.count({
        where: {
          bookingId,
          OR: [
            { failureReason: null },
            { failureReason: { not: GATEWAY_ERROR_REASON } },
          ],
        },
      });

      if (attempts >= MAX_PAYMENT_ATTEMPTS) {
        return fail('TOO_MANY_ATTEMPTS');
      }

      const payment = await tx.payment.create({
        data: {
          bookingId,
          provider: PAYMENT_PROVIDER,
          paymentMethod: PaymentMethod.CARD,
          amount: booking.totalAmount,
          currency: booking.currency,
        },
      });

      return ok({ payment, booking });
    }, TX_OPTIONS);
  }

  async markFailed(
    paymentId: string,
    reason: string,
  ): Promise<{
    userId: string;
    bookingId: string;
    bookingStatus: BookingStatus;
  } | null> {
    const updated = await this.prisma.payment.updateMany({
      where: { id: paymentId, status: TransactionStatus.PENDING },
      data: {
        status: TransactionStatus.FAILED,
        failedAt: new Date(),
        failureReason: reason.slice(0, 500),
      },
    });

    if (updated.count === 0) {
      return null;
    }

    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      select: {
        bookingId: true,
        booking: { select: { userId: true, status: true } },
      },
    });

    return payment
      ? {
          userId: payment.booking.userId,
          bookingId: payment.bookingId,
          bookingStatus: payment.booking.status,
        }
      : null;
  }

  settleSuccess(input: {
    paymentId: string;
    transactionId: string;
    amountCents: number;
    currency: string;
    method: PaymentMethod | null;
  }): Promise<SettleOutcome> {
    return this.prisma.$transaction(async (tx): Promise<SettleOutcome> => {
      const lookup = await tx.payment.findUnique({
        where: { id: input.paymentId },
        select: { bookingId: true },
      });

      if (!lookup) {
        return { kind: 'UNKNOWN_PAYMENT' };
      }

      await tx.$queryRaw`
        SELECT id FROM bookings WHERE id = ${lookup.bookingId}::uuid FOR UPDATE`;

      const payment = await tx.payment.findUniqueOrThrow({
        where: { id: input.paymentId },
      });

      if (
        payment.status === TransactionStatus.SUCCESS ||
        payment.status === TransactionStatus.REFUNDED
      ) {
        return { kind: 'ALREADY_PROCESSED' };
      }

      if (
        !payment.amount.mul(100).equals(input.amountCents) ||
        payment.currency.toUpperCase() !== input.currency.toUpperCase()
      ) {
        return { kind: 'AMOUNT_MISMATCH' };
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: TransactionStatus.SUCCESS,
          provider: PAYMENT_PROVIDER,
          transactionId: input.transactionId,
          paymentMethod: input.method ?? payment.paymentMethod,
          paidAt: new Date(),
          failedAt: null,
          failureReason: null,
        },
      });

      const earlier = await tx.payment.count({
        where: {
          bookingId: payment.bookingId,
          status: TransactionStatus.SUCCESS,
          id: { not: payment.id },
        },
      });

      if (earlier > 0) {
        return {
          kind: 'NEEDS_REFUND',
          paymentId: payment.id,
          reason: 'DUPLICATE',
        };
      }

      const confirmed = await this.bookings.confirmWithin(
        tx,
        payment.bookingId,
      );

      if (!confirmed.ok) {
        return {
          kind: 'NEEDS_REFUND',
          paymentId: payment.id,
          reason: 'BOOKING_CLOSED',
        };
      }

      return {
        kind: 'CONFIRMED',
        bookingId: payment.bookingId,
        issued: confirmed.value.issued,
      };
    }, TX_OPTIONS);
  }

  markRefunded(paymentId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.payment.updateMany({
        where: { id: paymentId, status: TransactionStatus.SUCCESS },
        data: {
          status: TransactionStatus.REFUNDED,
          refundedAt: new Date(),
        },
      });

      if (updated.count === 0) {
        return false;
      }

      const payment = await tx.payment.findUniqueOrThrow({
        where: { id: paymentId },
        select: { bookingId: true },
      });

      await tx.booking.updateMany({
        where: {
          id: payment.bookingId,
          status: { in: [BookingStatus.CANCELLED, BookingStatus.EXPIRED] },
        },
        data: { paymentStatus: PaymentStatus.REFUNDED },
      });

      return true;
    }, TX_OPTIONS);
  }
}

export type { Prisma };
