import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { UserRole } from '../../generated/prisma/enums';
import { CreateTicketTypeDto } from './dtos/create-ticket-type.dto';
import { ManagedTicketTypeDto } from './dtos/managed-ticket-type.dto';
import { TicketTypeDto } from './dtos/ticket-type.dto';
import { UpdateTicketTypeDto } from './dtos/update-ticket-type.dto';
import { TicketTypesService } from './ticket-types.service';

@Resolver(() => TicketTypeDto)
export class TicketTypesResolver {
  constructor(private readonly ticketTypesService: TicketTypesService) {}

  @Query(() => [TicketTypeDto])
  ticketTypes(@Args('eventId', ParseIdPipe) eventId: string) {
    return this.ticketTypesService.findByEvent(eventId);
  }

  @Query(() => [ManagedTicketTypeDto])
  @Auth(UserRole.ORGANIZER, UserRole.ADMIN)
  manageTicketTypes(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
  ) {
    return this.ticketTypesService.findManaged(user, eventId);
  }

  @Mutation(() => ManagedTicketTypeDto)
  @Auth(UserRole.ORGANIZER)
  createTicketType(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
    @Args('input') input: CreateTicketTypeDto,
  ) {
    return this.ticketTypesService.create(user.id, eventId, input);
  }

  @Mutation(() => ManagedTicketTypeDto)
  @Auth(UserRole.ORGANIZER)
  updateTicketType(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
    @Args('input') input: UpdateTicketTypeDto,
  ) {
    return this.ticketTypesService.update(user.id, id, input);
  }

  @Mutation(() => String)
  @Auth(UserRole.ORGANIZER)
  deleteTicketType(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.ticketTypesService.remove(user.id, id);
  }
}
