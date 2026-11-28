import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import {
  BookingStatus,
  EventStatus,
  TransactionStatus,
} from '../../generated/prisma/enums';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import type {
  CurrencyTotal,
  SeriesRow,
  StatusCount,
} from './helpers/admin.types';

const PAYMENT_INCLUDE = {
  booking: { select: { bookingNumber: true, userId: true } },
} satisfies Prisma.PaymentInclude;

const BOOKING_INCLUDE = {
  user: { select: { email: true } },
  event: { select: { title: true } },
  _count: { select: { items: true } },
} satisfies Prisma.BookingInclude;

const PAID_STATUSES = [TransactionStatus.SUCCESS, TransactionStatus.REFUNDED];

@Injectable()
export class AdminRepository {
  constructor(private readonly prisma: PrismaService) {}

  async usersByStatus(): Promise<StatusCount[]> {
    const rows = await this.prisma.user.groupBy({
      by: ['status'],
      where: { deletedAt: null },
      _count: { _all: true },
    });

    return rows.map((row) => ({ status: row.status, count: row._count._all }));
  }

  countNewUsers(since: Date) {
    return this.prisma.user.count({
      where: { deletedAt: null, createdAt: { gte: since } },
    });
  }

  async organizersByStatus(): Promise<StatusCount[]> {
    const rows = await this.prisma.organizer.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    return rows.map((row) => ({ status: row.status, count: row._count._all }));
  }

  async eventsByStatus(): Promise<StatusCount[]> {
    const rows = await this.prisma.event.groupBy({
      by: ['status'],
      where: { deletedAt: null },
      _count: { _all: true },
    });

    return rows.map((row) => ({ status: row.status, count: row._count._all }));
  }

  async bookingsByStatus(): Promise<StatusCount[]> {
    const rows = await this.prisma.booking.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    return rows.map((row) => ({ status: row.status, count: row._count._all }));
  }

  countBookingsSince(since: Date) {
    return this.prisma.booking.count({ where: { createdAt: { gte: since } } });
  }

  async ticketsByStatus(): Promise<StatusCount[]> {
    const rows = await this.prisma.ticket.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    return rows.map((row) => ({ status: row.status, count: row._count._all }));
  }

  countOverdueBookings(olderThan: Date) {
    return this.prisma.booking.count({
      where: { status: BookingStatus.PENDING, expiresAt: { lt: olderThan } },
    });
  }

  async countPaymentsNeedingRefund(): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ count: number }[]>`
      SELECT COUNT(*)::int AS count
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
        )`;

    return rows[0]?.count ?? 0;
  }

  async paidByCurrency(from: Date, to: Date): Promise<CurrencyTotal[]> {
    const rows = await this.prisma.payment.groupBy({
      by: ['currency'],
      where: { status: { in: PAID_STATUSES }, paidAt: { gte: from, lt: to } },
      _sum: { amount: true },
      _count: { _all: true },
    });

    return rows.map((row) => ({
      currency: row.currency,
      total: row._sum.amount?.toNumber() ?? 0,
      count: row._count._all,
    }));
  }

  async refundedByCurrency(from: Date, to: Date): Promise<CurrencyTotal[]> {
    const rows = await this.prisma.payment.groupBy({
      by: ['currency'],
      where: {
        status: TransactionStatus.REFUNDED,
        refundedAt: { gte: from, lt: to },
      },
      _sum: { amount: true },
      _count: { _all: true },
    });

    return rows.map((row) => ({
      currency: row.currency,
      total: row._sum.amount?.toNumber() ?? 0,
      count: row._count._all,
    }));
  }

  async revenueSeries(
    unit: 'day' | 'month',
    timezone: string,
    from: Date,
    to: Date,
  ): Promise<{ paid: SeriesRow[]; refunded: SeriesRow[] }> {
    const trunc = Prisma.raw(`'${unit}'`);

    const paid = await this.prisma.$queryRaw<SeriesRow[]>(Prisma.sql`
      SELECT
        to_char(date_trunc(${trunc}, ("paidAt" AT TIME ZONE 'UTC') AT TIME ZONE ${timezone}), 'YYYY-MM-DD') AS period,
        currency,
        SUM(amount)::float8 AS total,
        COUNT(*)::int AS count
      FROM payments
      WHERE status IN ('SUCCESS', 'REFUNDED')
        AND "paidAt" >= ${from} AND "paidAt" < ${to}
      GROUP BY 1, 2
      ORDER BY 1, 2`);

    const refunded = await this.prisma.$queryRaw<SeriesRow[]>(Prisma.sql`
      SELECT
        to_char(date_trunc(${trunc}, ("refundedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${timezone}), 'YYYY-MM-DD') AS period,
        currency,
        SUM(amount)::float8 AS total,
        COUNT(*)::int AS count
      FROM payments
      WHERE status = 'REFUNDED'
        AND "refundedAt" >= ${from} AND "refundedAt" < ${to}
      GROUP BY 1, 2
      ORDER BY 1, 2`);

    return { paid, refunded };
  }

  findPayments(params: {
    where: Prisma.PaymentWhereInput;
    skip: number;
    take: number;
  }) {
    return this.prisma.payment.findMany({
      ...params,
      include: PAYMENT_INCLUDE,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  countPayments(where: Prisma.PaymentWhereInput) {
    return this.prisma.payment.count({ where });
  }

  findPayment(id: string) {
    return this.prisma.payment.findUnique({
      where: { id },
      include: PAYMENT_INCLUDE,
    });
  }

  findBookings(params: {
    where: Prisma.BookingWhereInput;
    skip: number;
    take: number;
  }) {
    return this.prisma.booking.findMany({
      ...params,
      include: BOOKING_INCLUDE,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  countBookings(where: Prisma.BookingWhereInput) {
    return this.prisma.booking.count({ where });
  }
}

export { EventStatus };
