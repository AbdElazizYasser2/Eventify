import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationMessages } from '../../../common/constants/messages.constant';
import type { PaginationParams } from '../../../common/interfaces/pagination.interface';
import {
  buildPaginatedResult,
  getSkipTake,
} from '../../../common/utils/pagination.util';
import type { Prisma } from '../../../generated/prisma/client';
import { NotificationsFilterDto } from '../dtos/notifications-filter.dto';
import { toNotificationView } from '../helpers/notifications.utils';
import { NotificationsRepository } from '../notifications.repository';

@Injectable()
export class NotificationsQueryService {
  constructor(private readonly repository: NotificationsRepository) {}

  async findMine(
    userId: string,
    pagination: PaginationParams,
    filter?: NotificationsFilterDto,
  ) {
    const where: Prisma.NotificationWhereInput = {
      userId,
      ...(filter?.unreadOnly ? { isRead: false } : {}),
      ...(filter?.type ? { type: filter.type } : {}),
    };

    const [items, total] = await Promise.all([
      this.repository.findMany({ where, ...getSkipTake(pagination) }),
      this.repository.count(where),
    ]);

    return buildPaginatedResult(
      items.map(toNotificationView),
      total,
      pagination,
    );
  }

  unreadCount(userId: string) {
    return this.repository.countUnread(userId);
  }

  async markRead(userId: string, id: string) {
    await this.repository.markRead(userId, id);

    const notification = await this.repository.findOwned(userId, id);

    if (!notification) {
      throw new NotFoundException(NotificationMessages.NOT_FOUND);
    }

    return toNotificationView(notification);
  }

  markAllRead(userId: string) {
    return this.repository.markAllRead(userId);
  }

  async remove(userId: string, id: string): Promise<string> {
    const removed = await this.repository.remove(userId, id);

    if (!removed) {
      throw new NotFoundException(NotificationMessages.NOT_FOUND);
    }

    return NotificationMessages.DELETED;
  }
}
