import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationArgs } from '../../common/dtos/pagination-args.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { UserRole } from '../../generated/prisma/enums';
import { CreateVenueDto } from './dtos/create-venue.dto';
import { PaginatedVenuesDto } from './dtos/paginated-venues.dto';
import { UpdateVenueDto } from './dtos/update-venue.dto';
import { VenueDto } from './dtos/venue.dto';
import { VenuesFilterDto } from './dtos/venues-filter.dto';
import { VenuesService } from './venues.service';

@Resolver(() => VenueDto)
export class VenuesResolver {
  constructor(private readonly venuesService: VenuesService) {}

  @Query(() => PaginatedVenuesDto)
  venues(
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => VenuesFilterDto, nullable: true })
    filter?: VenuesFilterDto,
  ) {
    return this.venuesService.findAll(pagination, filter);
  }

  @Query(() => VenueDto)
  venue(@Args('id', ParseIdPipe) id: string) {
    return this.venuesService.findOne(id);
  }

  @Query(() => PaginatedVenuesDto)
  @Auth(UserRole.ORGANIZER)
  myVenues(
    @CurrentUser() user: AuthenticatedUser,
    @Args() pagination: PaginationArgs,
  ) {
    return this.venuesService.findMine(user.id, pagination);
  }

  @Mutation(() => VenueDto)
  @Auth(UserRole.ORGANIZER)
  createVenue(
    @CurrentUser() user: AuthenticatedUser,
    @Args('input') input: CreateVenueDto,
  ) {
    return this.venuesService.create(user.id, input);
  }

  @Mutation(() => VenueDto)
  @Auth(UserRole.ORGANIZER)
  updateVenue(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
    @Args('input') input: UpdateVenueDto,
  ) {
    return this.venuesService.update(user.id, id, input);
  }

  @Mutation(() => String)
  @Auth(UserRole.ORGANIZER, UserRole.ADMIN)
  deleteVenue(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.venuesService.remove(user, id);
  }
}
