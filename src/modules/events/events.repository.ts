import { Injectable } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import {
  BookingStatus,
  EventStatus,
  EventVisibility,
  OrganizerStatus,
  TicketStatus,
} from '../../generated/prisma/enums';

import { PrismaService } from '../../infrastructure/prisma/prisma.service';

const WORKFLOW_INCLUDE = {
  organizer: {
    select: {
      status: true,
      user: { select: { email: true, firstName: true } },
    },
  },
  venue: { select: { isActive: true } },
  category: { select: { isActive: true } },
  _count: { select: { ticketTypes: { where: { isActive: true } } } },
} satisfies Prisma.EventInclude;

@Injectable()
export class EventsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(params: {
    where: Prisma.EventWhereInput;
    orderBy: Prisma.EventOrderByWithRelationInput[];
    skip: number;
    take: number;
  }) {
    return this.prisma.event.findMany(params);
  }

  count(where: Prisma.EventWhereInput) {
    return this.prisma.event.count({ where });
  }

  findById(id: string) {
    return this.prisma.event.findFirst({ where: { id, deletedAt: null } });
  }

  findForWorkflow(id: string) {
    return this.prisma.event.findFirst({
      where: { id, deletedAt: null },
      include: WORKFLOW_INCLUDE,
    });
  }

  findPublicById(id: string) {
    return this.prisma.event.findFirst({
      where: {
        id,
        deletedAt: null,
        visibility: { in: [EventVisibility.PUBLIC, EventVisibility.UNLISTED] },
        status: {
          in: [
            EventStatus.PUBLISHED,
            EventStatus.CANCELLED,
            EventStatus.COMPLETED,
          ],
        },
        organizer: { is: { status: OrganizerStatus.APPROVED } },
      },
    });
  }

  create(data: Prisma.EventUncheckedCreateInput) {
    return this.prisma.event.create({ data });
  }

  guardedUpdate(
    id: string,
    allowedStatuses: EventStatus[],
    data: Prisma.EventUncheckedUpdateInput,
  ) {
    return this.prisma.event.update({
      where: { id, status: { in: allowedStatuses }, deletedAt: null },
      data,
    });
  }

  cancelWithCascade(id: string, reason: string) {
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM events WHERE id = ${id}::uuid FOR UPDATE`;

        const now = new Date();

        const event = await tx.event.update({
          where: { id, status: EventStatus.PUBLISHED, deletedAt: null },
          data: {
            status: EventStatus.CANCELLED,
            cancelledAt: now,
            cancellationReason: reason,
          },
        });

        const bookings = await tx.booking.updateMany({
          where: {
            eventId: id,
            status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
          },
          data: { status: BookingStatus.CANCELLED, cancelledAt: now },
        });

        const tickets = await tx.ticket.updateMany({
          where: { eventId: id, status: TicketStatus.VALID },
          data: { status: TicketStatus.CANCELLED },
        });

        return {
          event,
          cancelledBookings: bookings.count,
          cancelledTickets: tickets.count,
        };
      },
      { timeout: 15_000 },
    );
  }

  async sumTicketQuantity(eventId: string): Promise<number> {
    const result = await this.prisma.ticketType.aggregate({
      where: { eventId },
      _sum: { quantity: true },
    });

    return result._sum.quantity ?? 0;
  }
}
