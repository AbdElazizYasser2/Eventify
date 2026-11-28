import { Args, ID, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Throttle } from '@nestjs/throttler';
import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationArgs } from '../../common/dtos/pagination-args.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { UserRole } from '../../generated/prisma/enums';
import { FavoriteCheckDto } from './dtos/favorite-check.dto';
import { FavoriteDto } from './dtos/favorite.dto';
import { FavoritesFilterDto } from './dtos/favorites-filter.dto';
import { PaginatedFavoritesDto } from './dtos/paginated-favorites.dto';
import { FavoritesService } from './favorites.service';

@Resolver(() => FavoriteDto)
export class FavoritesResolver {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Mutation(() => Boolean)
  @Auth()
  @Throttle({ short: { ttl: 60_000, limit: 30 } })
  addFavoriteEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
  ) {
    return this.favoritesService.add(user.id, eventId);
  }

  @Mutation(() => Boolean)
  @Auth()
  @Throttle({ short: { ttl: 60_000, limit: 30 } })
  removeFavoriteEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
  ) {
    return this.favoritesService.remove(user.id, eventId);
  }

  @Query(() => PaginatedFavoritesDto)
  @Auth()
  myFavorites(
    @CurrentUser() user: AuthenticatedUser,
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => FavoritesFilterDto, nullable: true })
    filter?: FavoritesFilterDto,
  ) {
    return this.favoritesService.findMine(user.id, pagination, filter);
  }

  @Query(() => Boolean)
  @Auth()
  isEventFavorite(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
  ) {
    return this.favoritesService.isFavorite(user.id, eventId);
  }

  @Query(() => [ID])
  @Auth()
  myFavoriteEventIds(
    @CurrentUser() user: AuthenticatedUser,
    @Args('input') input: FavoriteCheckDto,
  ) {
    return this.favoritesService.findFavoritedIds(user.id, input.eventIds);
  }

  @Query(() => Int)
  @Auth(UserRole.ORGANIZER, UserRole.ADMIN)
  eventFavoritesCount(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
  ) {
    return this.favoritesService.countForEvent(user, eventId);
  }
}
