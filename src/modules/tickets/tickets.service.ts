import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import {
  EventTicketsFilterDto,
  MyTicketsFilterDto,
} from './dtos/tickets-filter.dto';
import { UpdateTicketAttendeeDto } from './dtos/update-ticket-attendee.dto';
import { TicketsAttendeeService } from './services/tickets-attendee.service';
import { TicketsCheckinService } from './services/tickets-checkin.service';
import { TicketsQueryService } from './services/tickets-query.service';

@Injectable()
export class TicketsService {
  constructor(
    private readonly queries: TicketsQueryService,
    private readonly attendee: TicketsAttendeeService,
    private readonly checkin: TicketsCheckinService,
  ) {}

  findMine(
    userId: string,
    pagination: PaginationParams,
    filter?: MyTicketsFilterDto,
  ) {
    return this.queries.findMine(userId, pagination, filter);
  }

  findOneMine(userId: string, id: string) {
    return this.queries.findOneMine(userId, id);
  }

  updateAttendee(userId: string, id: string, dto: UpdateTicketAttendeeDto) {
    return this.attendee.update(userId, id, dto);
  }

  findByEvent(
    user: AuthenticatedUser,
    eventId: string,
    pagination: PaginationParams,
    filter?: EventTicketsFilterDto,
  ) {
    return this.queries.findByEvent(user, eventId, pagination, filter);
  }

  statsForEvent(user: AuthenticatedUser, eventId: string) {
    return this.queries.statsForEvent(user, eventId);
  }

  checkIn(user: AuthenticatedUser, ticketCode: string) {
    return this.checkin.checkIn(user, ticketCode);
  }
}
