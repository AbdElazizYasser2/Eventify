import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import type { PaginationParams } from '../../../common/interfaces/pagination.interface';
import {
  buildPaginatedResult,
  getSkipTake,
} from '../../../common/utils/pagination.util';
import type { Prisma } from '../../../generated/prisma/client';
import { EventsService } from '../../events/events.service';
import { FavoritesFilterDto } from '../dtos/favorites-filter.dto';
import { FavoritesRepository } from '../favorites.repository';
import { VISIBLE_EVENT } from '../helpers/favorites.constants';
import { toFavoriteView } from '../helpers/favorites.utils';

@Injectable()
export class FavoritesQueryService {
  constructor(
    private readonly favoritesRepository: FavoritesRepository,
    private readonly eventsService: EventsService,
  ) {}

  async findMine(
    userId: string,
    pagination: PaginationParams,
    filter?: FavoritesFilterDto,
  ) {
    const where: Prisma.EventFavoriteWhereInput = {
      userId,
      event: {
        is: {
          ...VISIBLE_EVENT,
          ...(filter?.upcomingOnly ? { endDate: { gte: new Date() } } : {}),
        },
      },
    };

    const [items, total] = await Promise.all([
      this.favoritesRepository.findMany({ where, ...getSkipTake(pagination) }),
      this.favoritesRepository.count(where),
    ]);

    return buildPaginatedResult(items.map(toFavoriteView), total, pagination);
  }

  isFavorite(userId: string, eventId: string) {
    return this.favoritesRepository.exists(userId, eventId);
  }

  findFavoritedIds(userId: string, eventIds: string[]) {
    return this.favoritesRepository.findFavoritedIds(userId, eventIds);
  }

  async countForEvent(user: AuthenticatedUser, eventId: string) {
    await this.eventsService.getForManagement(user, eventId);

    return this.favoritesRepository.countByEvent(eventId);
  }
}
