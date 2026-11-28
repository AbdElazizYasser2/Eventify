import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationArgs } from '../../common/dtos/pagination-args.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { UserRole } from '../../generated/prisma/enums';
import { CreateEventDto } from './dtos/create-event.dto';
import { EventReasonDto } from './dtos/event-reason.dto';
import { EventDto } from './dtos/event.dto';
import { EventsFilterDto } from './dtos/events-filter.dto';
import { EventsStatusFilterDto } from './dtos/events-status-filter.dto';
import { ManagedEventDto } from './dtos/managed-event.dto';
import {
  PaginatedEventsDto,
  PaginatedManagedEventsDto,
} from './dtos/paginated-events.dto';
import { UpdateEventDto } from './dtos/update-event.dto';
import { EventsService } from './events.service';

@Resolver(() => EventDto)
export class EventsResolver {
  constructor(private readonly eventsService: EventsService) {}

  @Query(() => PaginatedEventsDto)
  events(
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => EventsFilterDto, nullable: true })
    filter?: EventsFilterDto,
  ) {
    return this.eventsService.findAll(pagination, filter);
  }

  @Query(() => EventDto)
  event(@Args('id', ParseIdPipe) id: string) {
    return this.eventsService.findOne(id);
  }

  @Query(() => PaginatedManagedEventsDto)
  @Auth(UserRole.ORGANIZER)
  myEvents(
    @CurrentUser() user: AuthenticatedUser,
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => EventsStatusFilterDto, nullable: true })
    filter?: EventsStatusFilterDto,
  ) {
    return this.eventsService.findMyEvents(user.id, pagination, filter?.status);
  }

  @Query(() => ManagedEventDto)
  @Auth(UserRole.ORGANIZER)
  myEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.eventsService.findMyEvent(user.id, id);
  }

  @Mutation(() => ManagedEventDto)
  @Auth(UserRole.ORGANIZER)
  createEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Args('input') input: CreateEventDto,
  ) {
    return this.eventsService.create(user.id, input);
  }

  @Mutation(() => ManagedEventDto)
  @Auth(UserRole.ORGANIZER)
  updateEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
    @Args('input') input: UpdateEventDto,
  ) {
    return this.eventsService.update(user.id, id, input);
  }

  @Mutation(() => ManagedEventDto)
  @Auth(UserRole.ORGANIZER)
  submitEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.eventsService.submit(user.id, id);
  }

  @Mutation(() => ManagedEventDto)
  @Auth(UserRole.ORGANIZER)
  withdrawEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.eventsService.withdraw(user.id, id);
  }

  @Mutation(() => ManagedEventDto)
  @Auth(UserRole.ORGANIZER, UserRole.ADMIN)
  cancelEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
    @Args('input') input: EventReasonDto,
  ) {
    return this.eventsService.cancel(user, id, input.reason);
  }

  @Mutation(() => String)
  @Auth(UserRole.ORGANIZER, UserRole.ADMIN)
  deleteEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.eventsService.remove(user, id);
  }

  @Query(() => PaginatedManagedEventsDto)
  @Auth(UserRole.ADMIN)
  adminEvents(
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => EventsStatusFilterDto, nullable: true })
    filter?: EventsStatusFilterDto,
  ) {
    return this.eventsService.findAllForAdmin(pagination, filter?.status);
  }

  @Mutation(() => ManagedEventDto)
  @Auth(UserRole.ADMIN)
  approveEvent(@Args('id', ParseIdPipe) id: string) {
    return this.eventsService.approve(id);
  }

  @Mutation(() => ManagedEventDto)
  @Auth(UserRole.ADMIN)
  rejectEvent(
    @Args('id', ParseIdPipe) id: string,
    @Args('input') input: EventReasonDto,
  ) {
    return this.eventsService.reject(id, input.reason);
  }
}
