import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EventMessages,
  FavoriteMessages,
} from '../../../common/constants/messages.constant';
import { hasPrismaCode } from '../../../common/utils/prisma-error.util';
import { UserStatus } from '../../../generated/prisma/enums';
import { EventsService } from '../../events/events.service';
import { FavoritesRepository } from '../favorites.repository';
import { MAX_FAVORITES } from '../helpers/favorites.constants';

@Injectable()
export class FavoritesManagementService {
  constructor(
    private readonly favoritesRepository: FavoritesRepository,
    private readonly eventsService: EventsService,
  ) {}

  async add(userId: string, eventId: string): Promise<boolean> {
    const user = await this.favoritesRepository.findUserStatus(userId);

    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException(FavoriteMessages.ACCOUNT_INACTIVE);
    }

    await this.eventsService.findOne(eventId);

    if (await this.favoritesRepository.exists(userId, eventId)) {
      return true;
    }

    if ((await this.favoritesRepository.count({ userId })) >= MAX_FAVORITES) {
      throw new ConflictException(FavoriteMessages.LIMIT_REACHED);
    }

    try {
      await this.favoritesRepository.add(userId, eventId);
    } catch (error) {
      if (hasPrismaCode(error, 'P2003')) {
        throw new NotFoundException(EventMessages.NOT_FOUND);
      }
      throw error;
    }

    return true;
  }

  async remove(userId: string, eventId: string): Promise<boolean> {
    await this.favoritesRepository.remove(userId, eventId);

    return false;
  }
}
