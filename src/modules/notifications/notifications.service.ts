import { Injectable, Logger } from '@nestjs/common';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import { NotificationsFilterDto } from './dtos/notifications-filter.dto';
import { MESSAGE_MAX, TITLE_MAX } from './helpers/notifications.constants';
import type { NotifyInput } from './helpers/notifications.types';
import { clip } from './helpers/notifications.utils';
import { NotificationsProducer } from './notifications.producer';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsQueryService } from './services/notifications-query.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly queries: NotificationsQueryService,
    private readonly repository: NotificationsRepository,
    private readonly producer: NotificationsProducer,
  ) {}

  async notify(input: NotifyInput): Promise<void> {
    try {
      await this.repository.create({
        userId: input.userId,
        type: input.type,
        title: clip(input.title, TITLE_MAX),
        message: clip(input.message, MESSAGE_MAX),
        ...(input.data ? { data: input.data } : {}),
      });
    } catch (err) {
      this.logger.error(`Failed to create ${input.type} notification`, err);
    }
  }

  async notifyEventCancelled(eventId: string): Promise<void> {
    try {
      await this.producer.scheduleEventCancelled(eventId);
    } catch (err) {
      this.logger.error(
        `Failed to queue cancellation notifications for event ${eventId}`,
        err,
      );
    }
  }

  findMine(
    userId: string,
    pagination: PaginationParams,
    filter?: NotificationsFilterDto,
  ) {
    return this.queries.findMine(userId, pagination, filter);
  }

  unreadCount(userId: string) {
    return this.queries.unreadCount(userId);
  }

  markRead(userId: string, id: string) {
    return this.queries.markRead(userId, id);
  }

  markAllRead(userId: string) {
    return this.queries.markAllRead(userId);
  }

  remove(userId: string, id: string) {
    return this.queries.remove(userId, id);
  }
}
