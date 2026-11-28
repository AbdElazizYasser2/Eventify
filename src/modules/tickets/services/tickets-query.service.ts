import { Injectable, NotFoundException } from '@nestjs/common';
import { TicketMessages } from '../../../common/constants/messages.constant';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import type { PaginationParams } from '../../../common/interfaces/pagination.interface';
import {
  buildPaginatedResult,
  getSkipTake,
} from '../../../common/utils/pagination.util';
import type { Prisma } from '../../../generated/prisma/client';
import { TicketStatus } from '../../../generated/prisma/enums';
import { EventsService } from '../../events/events.service';
import {
  EventTicketsFilterDto,
  MyTicketsFilterDto,
} from '../dtos/tickets-filter.dto';
import { toManagedView, toOwnerView } from '../helpers/tickets.utils';
import { TicketsRepository } from '../tickets.repository';

@Injectable()
export class TicketsQueryService {
  constructor(
    private readonly ticketsRepository: TicketsRepository,
    private readonly eventsService: EventsService,
  ) {}

  async findMine(
    userId: string,
    pagination: PaginationParams,
    filter?: MyTicketsFilterDto,
  ) {
    const where: Prisma.TicketWhereInput = {
      bookingItem: { booking: { userId } },
      ...(filter?.status ? { status: filter.status } : {}),
      ...(filter?.eventId ? { eventId: filter.eventId } : {}),
    };

    const [items, total] = await Promise.all([
      this.ticketsRepository.findMany({ where, ...getSkipTake(pagination) }),
      this.ticketsRepository.count(where),
    ]);

    return buildPaginatedResult(items.map(toOwnerView), total, pagination);
  }

  async findOneMine(userId: string, id: string) {
    const ticket = await this.ticketsRepository.findOwned(userId, id);

    if (!ticket) {
      throw new NotFoundException(TicketMessages.NOT_FOUND);
    }

    return toOwnerView(ticket);
  }

  async findByEvent(
    user: AuthenticatedUser,
    eventId: string,
    pagination: PaginationParams,
    filter?: EventTicketsFilterDto,
  ) {
    await this.eventsService.getForManagement(user, eventId);

    const where: Prisma.TicketWhereInput = {
      eventId,
      ...(filter?.status ? { status: filter.status } : {}),
    };

    const [items, total] = await Promise.all([
      this.ticketsRepository.findMany({ where, ...getSkipTake(pagination) }),
      this.ticketsRepository.count(where),
    ]);

    return buildPaginatedResult(items.map(toManagedView), total, pagination);
  }

  async statsForEvent(user: AuthenticatedUser, eventId: string) {
    await this.eventsService.getForManagement(user, eventId);

    const rows = await this.ticketsRepository.countByStatus(eventId);
    const counts = new Map(rows.map((row) => [row.status, row._count._all]));

    const valid = counts.get(TicketStatus.VALID) ?? 0;
    const used = counts.get(TicketStatus.USED) ?? 0;
    const cancelled = counts.get(TicketStatus.CANCELLED) ?? 0;
    const expired = counts.get(TicketStatus.EXPIRED) ?? 0;

    return {
      total: valid + used + cancelled + expired,
      valid,
      used,
      cancelled,
      expired,
    };
  }
}
