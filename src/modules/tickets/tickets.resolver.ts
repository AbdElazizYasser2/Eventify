import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Throttle } from '@nestjs/throttler';
import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationArgs } from '../../common/dtos/pagination-args.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { UserRole } from '../../generated/prisma/enums';
import { ManagedTicketDto } from './dtos/managed-ticket.dto';
import {
  PaginatedManagedTicketsDto,
  PaginatedTicketsDto,
} from './dtos/paginated-tickets.dto';
import { TicketStatsDto } from './dtos/ticket-stats.dto';
import { TicketDto } from './dtos/ticket.dto';
import {
  EventTicketsFilterDto,
  MyTicketsFilterDto,
} from './dtos/tickets-filter.dto';
import { UpdateTicketAttendeeDto } from './dtos/update-ticket-attendee.dto';
import { TicketsService } from './tickets.service';

@Resolver(() => TicketDto)
export class TicketsResolver {
  constructor(private readonly ticketsService: TicketsService) {}

  @Query(() => PaginatedTicketsDto)
  @Auth()
  myTickets(
    @CurrentUser() user: AuthenticatedUser,
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => MyTicketsFilterDto, nullable: true })
    filter?: MyTicketsFilterDto,
  ) {
    return this.ticketsService.findMine(user.id, pagination, filter);
  }

  @Query(() => TicketDto)
  @Auth()
  myTicket(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.ticketsService.findOneMine(user.id, id);
  }

  @Mutation(() => TicketDto)
  @Auth()
  updateTicketAttendee(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
    @Args('input') input: UpdateTicketAttendeeDto,
  ) {
    return this.ticketsService.updateAttendee(user.id, id, input);
  }

  @Query(() => PaginatedManagedTicketsDto)
  @Auth(UserRole.ORGANIZER, UserRole.ADMIN)
  eventTickets(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => EventTicketsFilterDto, nullable: true })
    filter?: EventTicketsFilterDto,
  ) {
    return this.ticketsService.findByEvent(user, eventId, pagination, filter);
  }

  @Query(() => TicketStatsDto)
  @Auth(UserRole.ORGANIZER, UserRole.ADMIN)
  eventTicketStats(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
  ) {
    return this.ticketsService.statsForEvent(user, eventId);
  }

  @Mutation(() => ManagedTicketDto)
  @Auth(UserRole.ORGANIZER, UserRole.ADMIN)
  @Throttle({
    short: { ttl: 1_000, limit: 10 },
    medium: { ttl: 10_000, limit: 60 },
    long: { ttl: 60_000, limit: 300 },
  })
  checkInTicket(
    @CurrentUser() user: AuthenticatedUser,
    @Args('ticketCode', ParseIdPipe) ticketCode: string,
  ) {
    return this.ticketsService.checkIn(user, ticketCode);
  }
}
