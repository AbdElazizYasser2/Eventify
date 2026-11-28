import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import { FavoritesFilterDto } from './dtos/favorites-filter.dto';
import { FavoritesManagementService } from './services/favorites-management.service';
import { FavoritesQueryService } from './services/favorites-query.service';

@Injectable()
export class FavoritesService {
  constructor(
    private readonly queries: FavoritesQueryService,
    private readonly management: FavoritesManagementService,
  ) {}

  add(userId: string, eventId: string) {
    return this.management.add(userId, eventId);
  }

  remove(userId: string, eventId: string) {
    return this.management.remove(userId, eventId);
  }

  findMine(
    userId: string,
    pagination: PaginationParams,
    filter?: FavoritesFilterDto,
  ) {
    return this.queries.findMine(userId, pagination, filter);
  }

  isFavorite(userId: string, eventId: string) {
    return this.queries.isFavorite(userId, eventId);
  }

  findFavoritedIds(userId: string, eventIds: string[]) {
    return this.queries.findFavoritedIds(userId, eventIds);
  }

  countForEvent(user: AuthenticatedUser, eventId: string) {
    return this.queries.countForEvent(user, eventId);
  }
}
