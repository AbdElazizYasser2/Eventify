import { Injectable } from '@nestjs/common';
import { EventStatus, TicketStatus } from '../../generated/prisma/enums';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

const TX_OPTIONS = { timeout: 10_000 };

@Injectable()
export class EventLifecycleRepository {
  constructor(private readonly prisma: PrismaService) {}

  findEndedIds(now: Date, limit: number) {
    return this.prisma.event.findMany({
      where: {
        status: EventStatus.PUBLISHED,
        deletedAt: null,
        endDate: { lte: now },
      },
      select: { id: true },
      orderBy: { endDate: 'asc' },
      take: limit,
    });
  }

  complete(id: string): Promise<{ expiredTickets: number } | null> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM events WHERE id = ${id}::uuid FOR UPDATE`;

      const updated = await tx.event.updateMany({
        where: {
          id,
          status: EventStatus.PUBLISHED,
          deletedAt: null,
          endDate: { lte: new Date() },
        },
        data: { status: EventStatus.COMPLETED },
      });

      if (updated.count === 0) {
        return null;
      }

      const tickets = await tx.ticket.updateMany({
        where: { eventId: id, status: TicketStatus.VALID },
        data: { status: TicketStatus.EXPIRED },
      });

      return { expiredTickets: tickets.count };
    }, TX_OPTIONS);
  }

  async findEventIdsWithStaleTickets(limit: number): Promise<string[]> {
    const rows = await this.prisma.ticket.findMany({
      where: {
        status: TicketStatus.VALID,
        event: { status: EventStatus.COMPLETED },
      },
      select: { eventId: true },
      distinct: ['eventId'],
      take: limit,
    });

    return rows.map((row) => row.eventId);
  }

  async expireTickets(eventId: string): Promise<number> {
    const result = await this.prisma.ticket.updateMany({
      where: {
        eventId,
        status: TicketStatus.VALID,
        event: { status: EventStatus.COMPLETED },
      },
      data: { status: TicketStatus.EXPIRED },
    });

    return result.count;
  }
}
