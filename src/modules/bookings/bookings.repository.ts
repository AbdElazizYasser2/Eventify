import { Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { hasPrismaCode } from '../../common/utils/prisma-error.util';
import { Prisma } from '../../generated/prisma/client';
import {
  BookingStatus,
  EventStatus,
  EventVisibility,
  OrganizerStatus,
  PaymentStatus,
} from '../../generated/prisma/enums';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import {
  BOOKING_INCLUDE,
  BOOKING_TTL_MS,
  MAX_PENDING_PER_EVENT,
  NUMBER_ATTEMPTS,
} from './helpers/bookings.constants';
import {
  BookingAbort,
  type BookingFailure,
  type BookingLine,
  type BookingResult,
  type BookingWithItems,
} from './helpers/bookings.types';

const TX_OPTIONS = { timeout: 10_000 };

function ok<T>(value: T): BookingResult<T> {
  return { ok: true, value };
}

function fail<T>(reason: BookingFailure): BookingResult<T> {
  return { ok: false, reason };
}

function generateBookingNumber(now: Date): string {
  const date = now.toISOString().slice(0, 10).replace(/-/g, '');

  return `BK-${date}-${randomBytes(4).toString('hex').toUpperCase()}`;
}

function byId(a: BookingLine, b: BookingLine): number {
  if (a.ticketTypeId < b.ticketTypeId) return -1;
  if (a.ticketTypeId > b.ticketTypeId) return 1;
  return 0;
}

@Injectable()
export class BookingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveUser(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
  }

  findMany(params: {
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

  count(where: Prisma.BookingWhereInput) {
    return this.prisma.booking.count({ where });
  }

  findOwned(userId: string, id: string) {
    return this.prisma.booking.findFirst({
      where: { id, userId },
      include: BOOKING_INCLUDE,
    });
  }

  findForEmail(id: string) {
    return this.prisma.booking.findUnique({
      where: { id },
      include: {
        ...BOOKING_INCLUDE,
        user: { select: { email: true, firstName: true } },
        event: { select: { title: true, startDate: true, timezone: true } },
      },
    });
  }

  findOverdueIds(limit: number) {
    return this.prisma.booking.findMany({
      where: { status: BookingStatus.PENDING, expiresAt: { lte: new Date() } },
      select: { id: true },
      orderBy: { expiresAt: 'asc' },
      take: limit,
    });
  }

  async create(
    userId: string,
    eventId: string,
    lines: BookingLine[],
  ): Promise<BookingResult<BookingWithItems>> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.createOnce(userId, eventId, lines);
      } catch (error) {
        if (!hasPrismaCode(error, 'P2002') || attempt >= NUMBER_ATTEMPTS) {
          throw error;
        }
      }
    }
  }

  private async createOnce(
    userId: string,
    eventId: string,
    lines: BookingLine[],
  ): Promise<BookingResult<BookingWithItems>> {
    try {
      const booking = await this.prisma.$transaction(async (tx) => {
        const now = new Date();

        await tx.$queryRaw`SELECT id FROM events WHERE id = ${eventId}::uuid FOR UPDATE`;

        const event = await tx.event.findFirst({
          where: { id: eventId, deletedAt: null },
          select: {
            status: true,
            visibility: true,
            endDate: true,
            registrationOpensAt: true,
            registrationClosesAt: true,
            organizer: { select: { status: true, userId: true } },
          },
        });

        if (
          !event ||
          event.status !== EventStatus.PUBLISHED ||
          event.visibility === EventVisibility.PRIVATE ||
          event.organizer.status !== OrganizerStatus.APPROVED
        ) {
          throw new BookingAbort('EVENT_UNAVAILABLE');
        }

        if (event.endDate <= now) {
          throw new BookingAbort('EVENT_ENDED');
        }

        if (
          (event.registrationOpensAt && event.registrationOpensAt > now) ||
          (event.registrationClosesAt && event.registrationClosesAt < now)
        ) {
          throw new BookingAbort('REGISTRATION_CLOSED');
        }

        if (event.organizer.userId === userId) {
          throw new BookingAbort('OWN_EVENT');
        }

        const pending = await tx.booking.count({
          where: {
            userId,
            eventId,
            status: BookingStatus.PENDING,
            expiresAt: { gt: now },
          },
        });

        if (pending >= MAX_PENDING_PER_EVENT) {
          throw new BookingAbort('TOO_MANY_PENDING');
        }

        const sorted = [...lines].sort(byId);

        const ticketTypes = await tx.ticketType.findMany({
          where: { id: { in: sorted.map((line) => line.ticketTypeId) } },
        });
        const ticketTypesById = new Map(ticketTypes.map((t) => [t.id, t]));

        let total = new Prisma.Decimal(0);
        let currency: string | null = null;
        const items: Prisma.BookingItemUncheckedCreateWithoutBookingInput[] =
          [];

        for (const line of sorted) {
          const ticketType = ticketTypesById.get(line.ticketTypeId);

          if (
            !ticketType ||
            ticketType.eventId !== eventId ||
            !ticketType.isActive
          ) {
            throw new BookingAbort('TICKET_TYPE_INVALID');
          }

          if (
            (ticketType.saleStartsAt && ticketType.saleStartsAt > now) ||
            (ticketType.saleEndsAt && ticketType.saleEndsAt <= now)
          ) {
            throw new BookingAbort('NOT_ON_SALE');
          }

          currency ??= ticketType.currency;
          if (ticketType.currency !== currency) {
            throw new BookingAbort('TICKET_TYPE_INVALID');
          }

          const affected = await tx.$executeRaw`
            UPDATE ticket_types
            SET sold = sold + ${line.quantity}::int, "updatedAt" = NOW()
            WHERE id = ${ticketType.id}::uuid
              AND sold + ${line.quantity}::int <= quantity`;

          if (affected !== 1) {
            throw new BookingAbort('SOLD_OUT');
          }

          const subtotal = ticketType.price.mul(line.quantity);
          total = total.add(subtotal);

          items.push({
            ticketTypeId: ticketType.id,
            quantity: line.quantity,
            unitPrice: ticketType.price,
            subtotal,
          });
        }

        const isFree = total.isZero();

        const created = await tx.booking.create({
          data: {
            userId,
            eventId,
            bookingNumber: generateBookingNumber(now),
            status: isFree ? BookingStatus.CONFIRMED : BookingStatus.PENDING,
            paymentStatus: isFree ? PaymentStatus.PAID : PaymentStatus.UNPAID,
            totalAmount: total,
            currency: currency ?? 'EGP',
            expiresAt: isFree ? null : new Date(now.getTime() + BOOKING_TTL_MS),
            confirmedAt: isFree ? now : null,
            items: { create: items },
          },
          include: BOOKING_INCLUDE,
        });

        if (isFree) {
          await this.issueTickets(tx, created);
        }

        return created;
      }, TX_OPTIONS);

      return ok(booking);
    } catch (error) {
      if (error instanceof BookingAbort) {
        return fail(error.reason);
      }
      throw error;
    }
  }

  confirm(
    bookingId: string,
  ): Promise<BookingResult<{ booking: BookingWithItems; issued: boolean }>> {
    return this.prisma.$transaction(
      (tx) => this.confirmWithin(tx, bookingId),
      TX_OPTIONS,
    );
  }

  async confirmWithin(
    tx: Prisma.TransactionClient,
    bookingId: string,
  ): Promise<BookingResult<{ booking: BookingWithItems; issued: boolean }>> {
    const updated = await tx.booking.updateMany({
      where: { id: bookingId, status: BookingStatus.PENDING },
      data: {
        status: BookingStatus.CONFIRMED,
        paymentStatus: PaymentStatus.PAID,
        confirmedAt: new Date(),
        expiresAt: null,
      },
    });

    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: BOOKING_INCLUDE,
    });

    if (!booking) {
      return fail('NOT_FOUND');
    }

    if (updated.count === 0) {
      return booking.status === BookingStatus.CONFIRMED
        ? ok({ booking, issued: false })
        : fail('NOT_PENDING');
    }

    await this.issueTickets(tx, booking);

    return ok({ booking, issued: true });
  }

  cancelPending(
    userId: string,
    id: string,
  ): Promise<BookingResult<BookingWithItems>> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.booking.updateMany({
        where: { id, userId, status: BookingStatus.PENDING },
        data: { status: BookingStatus.CANCELLED, cancelledAt: new Date() },
      });

      if (updated.count === 0) {
        const exists = await tx.booking.findFirst({
          where: { id, userId },
          select: { id: true },
        });

        return fail(exists ? 'NOT_PENDING' : 'NOT_FOUND');
      }

      await this.releaseStock(tx, id);

      return ok(
        await tx.booking.findUniqueOrThrow({
          where: { id },
          include: BOOKING_INCLUDE,
        }),
      );
    }, TX_OPTIONS);
  }

  expire(id: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.booking.updateMany({
        where: {
          id,
          status: BookingStatus.PENDING,
          expiresAt: { lte: new Date() },
        },
        data: { status: BookingStatus.EXPIRED },
      });

      if (updated.count === 0) {
        return false;
      }

      await this.releaseStock(tx, id);

      return true;
    }, TX_OPTIONS);
  }

  private async issueTickets(
    tx: Prisma.TransactionClient,
    booking: Pick<BookingWithItems, 'eventId' | 'items'>,
  ) {
    const data = booking.items.flatMap((item) =>
      Array.from({ length: item.quantity }, () => ({
        bookingItemId: item.id,
        eventId: booking.eventId,
      })),
    );

    await tx.ticket.createMany({ data });
  }

  private async releaseStock(tx: Prisma.TransactionClient, bookingId: string) {
    const items = await tx.bookingItem.findMany({
      where: { bookingId },
      select: { ticketTypeId: true, quantity: true },
      orderBy: { ticketTypeId: 'asc' },
    });

    for (const item of items) {
      await tx.$executeRaw`
        UPDATE ticket_types
        SET sold = GREATEST(sold - ${item.quantity}::int, 0), "updatedAt" = NOW()
        WHERE id = ${item.ticketTypeId}::uuid`;
    }
  }
}
