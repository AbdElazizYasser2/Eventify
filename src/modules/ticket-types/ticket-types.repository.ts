import { Injectable } from '@nestjs/common';
import type { Prisma, TicketType } from '../../generated/prisma/client';
import { EventStatus } from '../../generated/prisma/enums';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { MAX_TICKET_TYPES_PER_EVENT } from './helpers/ticket-types.constants';
import type {
  TicketTypeChanges,
  TxFailure,
  TxResult,
} from './helpers/ticket-types.types';

const EDITABLE_EVENT_STATUSES: EventStatus[] = [
  EventStatus.DRAFT,
  EventStatus.PUBLISHED,
];

const TX_OPTIONS = { timeout: 10_000 };

function ok<T>(value: T): TxResult<T> {
  return { ok: true, value };
}

function fail<T>(reason: TxFailure): TxResult<T> {
  return { ok: false, reason };
}

@Injectable()
export class TicketTypesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.ticketType.findUnique({ where: { id } });
  }

  findActiveByEvent(eventId: string) {
    return this.prisma.ticketType.findMany({
      where: { eventId, isActive: true },
      orderBy: [{ price: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  findAllByEvent(eventId: string) {
    return this.prisma.ticketType.findMany({
      where: { eventId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  create(
    data: Prisma.TicketTypeUncheckedCreateInput,
  ): Promise<TxResult<TicketType>> {
    return this.prisma.$transaction(async (tx) => {
      const event = await this.lockEvent(tx, data.eventId);

      if (!event || !EDITABLE_EVENT_STATUSES.includes(event.status)) {
        return fail<TicketType>('EVENT_STATE');
      }

      const totals = await tx.ticketType.aggregate({
        where: { eventId: data.eventId },
        _count: true,
        _sum: { quantity: true },
      });

      if (totals._count >= MAX_TICKET_TYPES_PER_EVENT) {
        return fail<TicketType>('TOO_MANY');
      }

      const capacity = event.maxAttendees ?? event.venue.capacity;

      if ((totals._sum.quantity ?? 0) + data.quantity > capacity) {
        return fail<TicketType>('CAPACITY');
      }

      return ok(await tx.ticketType.create({ data }));
    }, TX_OPTIONS);
  }

  update(
    eventId: string,
    id: string,
    changes: TicketTypeChanges,
  ): Promise<TxResult<TicketType>> {
    return this.prisma.$transaction(async (tx) => {
      const event = await this.lockEvent(tx, eventId);

      if (!event || !EDITABLE_EVENT_STATUSES.includes(event.status)) {
        return fail<TicketType>('EVENT_STATE');
      }

      const current = await tx.ticketType.findFirst({ where: { id, eventId } });

      if (!current) {
        return fail<TicketType>('NOT_FOUND');
      }

      const quantity = changes.quantity ?? current.quantity;

      if (quantity < current.sold) {
        return fail<TicketType>('BELOW_SOLD');
      }

      if (changes.quantity !== undefined) {
        const others = await tx.ticketType.aggregate({
          where: { eventId, id: { not: id } },
          _sum: { quantity: true },
        });

        const capacity = event.maxAttendees ?? event.venue.capacity;

        if ((others._sum.quantity ?? 0) + quantity > capacity) {
          return fail<TicketType>('CAPACITY');
        }
      }

      if (
        changes.isActive === false &&
        current.isActive &&
        event.status === EventStatus.PUBLISHED &&
        (await this.countOtherActive(tx, eventId, id)) === 0
      ) {
        return fail<TicketType>('LAST_ACTIVE');
      }

      const updated = await tx.ticketType.updateMany({
        where: { id, sold: { lte: quantity } },
        data: changes,
      });

      if (updated.count === 0) {
        return fail<TicketType>('BELOW_SOLD');
      }

      return ok(await tx.ticketType.findUniqueOrThrow({ where: { id } }));
    }, TX_OPTIONS);
  }

  remove(eventId: string, id: string): Promise<TxResult<null>> {
    return this.prisma.$transaction(async (tx) => {
      const event = await this.lockEvent(tx, eventId);

      if (!event || !EDITABLE_EVENT_STATUSES.includes(event.status)) {
        return fail<null>('EVENT_STATE');
      }

      const current = await tx.ticketType.findFirst({ where: { id, eventId } });

      if (!current) {
        return fail<null>('NOT_FOUND');
      }

      if (current.sold > 0) {
        return fail<null>('HAS_SALES');
      }

      if (
        current.isActive &&
        event.status === EventStatus.PUBLISHED &&
        (await this.countOtherActive(tx, eventId, id)) === 0
      ) {
        return fail<null>('LAST_ACTIVE');
      }

      const deleted = await tx.ticketType.deleteMany({
        where: { id, sold: 0 },
      });

      if (deleted.count === 0) {
        return fail<null>('HAS_SALES');
      }

      return ok(null);
    }, TX_OPTIONS);
  }

  private async lockEvent(tx: Prisma.TransactionClient, eventId: string) {
    await tx.$queryRaw`SELECT id FROM events WHERE id = ${eventId}::uuid FOR UPDATE`;

    return tx.event.findFirst({
      where: { id: eventId, deletedAt: null },
      select: {
        status: true,
        maxAttendees: true,
        venue: { select: { capacity: true } },
      },
    });
  }

  private countOtherActive(
    tx: Prisma.TransactionClient,
    eventId: string,
    excludeId: string,
  ) {
    return tx.ticketType.count({
      where: { eventId, isActive: true, id: { not: excludeId } },
    });
  }
}
