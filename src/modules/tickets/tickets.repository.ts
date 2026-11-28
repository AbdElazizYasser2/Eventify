import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import {
  BookingStatus,
  EventStatus,
  TicketStatus,
} from '../../generated/prisma/enums';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { TICKET_INCLUDE } from './helpers/tickets.constants';

@Injectable()
export class TicketsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(params: {
    where: Prisma.TicketWhereInput;
    skip: number;
    take: number;
  }) {
    return this.prisma.ticket.findMany({
      ...params,
      include: TICKET_INCLUDE,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  count(where: Prisma.TicketWhereInput) {
    return this.prisma.ticket.count({ where });
  }

  findOwned(userId: string, id: string) {
    return this.prisma.ticket.findFirst({
      where: { id, bookingItem: { booking: { userId } } },
      include: TICKET_INCLUDE,
    });
  }

  findById(id: string) {
    return this.prisma.ticket.findUnique({
      where: { id },
      include: TICKET_INCLUDE,
    });
  }

  findByCode(ticketCode: string) {
    return this.prisma.ticket.findUnique({
      where: { ticketCode },
      select: {
        id: true,
        eventId: true,
        status: true,
        checkedInAt: true,
        bookingItem: {
          select: { booking: { select: { status: true } } },
        },
      },
    });
  }

  countByStatus(eventId: string) {
    return this.prisma.ticket.groupBy({
      by: ['status'],
      where: { eventId },
      _count: { _all: true },
    });
  }

  async updateAttendee(
    userId: string,
    id: string,
    data: Prisma.TicketUpdateManyMutationInput,
  ): Promise<boolean> {
    const result = await this.prisma.ticket.updateMany({
      where: {
        id,
        status: TicketStatus.VALID,
        bookingItem: { booking: { userId } },
        event: { endDate: { gt: new Date() } },
      },
      data,
    });

    return result.count === 1;
  }

  async markUsed(id: string, checkedInBy: string): Promise<boolean> {
    const result = await this.prisma.ticket.updateMany({
      where: {
        id,
        status: TicketStatus.VALID,
        event: { status: EventStatus.PUBLISHED },
        bookingItem: { booking: { status: BookingStatus.CONFIRMED } },
      },
      data: {
        status: TicketStatus.USED,
        checkedInAt: new Date(),
        checkedInBy,
      },
    });

    return result.count === 1;
  }
}
