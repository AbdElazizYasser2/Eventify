import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import {
  BookingStatus,
  EventStatus,
  NotificationType,
  PaymentStatus,
  UserStatus,
} from '../../generated/prisma/enums';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class NotificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(params: {
    where: Prisma.NotificationWhereInput;
    skip: number;
    take: number;
  }) {
    return this.prisma.notification.findMany({
      ...params,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  count(where: Prisma.NotificationWhereInput) {
    return this.prisma.notification.count({ where });
  }

  findOwned(userId: string, id: string) {
    return this.prisma.notification.findFirst({ where: { id, userId } });
  }

  countUnread(userId: string) {
    return this.prisma.notification.count({
      where: { userId, isRead: false },
    });
  }

  create(data: Prisma.NotificationUncheckedCreateInput) {
    return this.prisma.notification.create({ data });
  }

  async createMany(data: Prisma.NotificationCreateManyInput[]) {
    await this.prisma.notification.createMany({ data });
  }

  async markRead(userId: string, id: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { id, userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllRead(userId: string): Promise<number> {
    const result = await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    return result.count;
  }

  async remove(userId: string, id: string): Promise<boolean> {
    const result = await this.prisma.notification.deleteMany({
      where: { id, userId },
    });

    return result.count === 1;
  }

  async deleteOld(readBefore: Date, anyBefore: Date): Promise<number> {
    const result = await this.prisma.notification.deleteMany({
      where: {
        OR: [
          { isRead: true, createdAt: { lt: readBefore } },
          { createdAt: { lt: anyBefore } },
        ],
      },
    });

    return result.count;
  }

  findEvent(id: string) {
    return this.prisma.event.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        status: true,
        startDate: true,
        timezone: true,
        cancelledAt: true,
        cancellationReason: true,
      },
    });
  }

  findUpcomingEventIds(from: Date, to: Date, limit: number) {
    return this.prisma.event.findMany({
      where: {
        deletedAt: null,
        status: EventStatus.PUBLISHED,
        startDate: { gt: from, lte: to },
      },
      select: { id: true },
      orderBy: { startDate: 'asc' },
      take: limit,
    });
  }

  async audienceUserIds(
    where: Prisma.BookingWhereInput,
    take: number,
    after?: string,
  ): Promise<string[]> {
    const rows = await this.prisma.booking.groupBy({
      by: ['userId'],
      where: after ? { AND: [where, { userId: { gt: after } }] } : where,
      orderBy: { userId: 'asc' },
      take,
    });

    return rows.map((row) => row.userId);
  }

  async paidUserIds(
    where: Prisma.BookingWhereInput,
    userIds: string[],
  ): Promise<string[]> {
    const rows = await this.prisma.booking.findMany({
      where: {
        AND: [
          where,
          { paymentStatus: PaymentStatus.PAID, userId: { in: userIds } },
        ],
      },
      select: { userId: true },
      distinct: ['userId'],
    });

    return rows.map((row) => row.userId);
  }

  async notifiedUserIds(
    userIds: string[],
    type: NotificationType,
    eventId: string,
  ): Promise<string[]> {
    const rows = await this.prisma.notification.findMany({
      where: {
        userId: { in: userIds },
        type,
        data: { path: ['eventId'], equals: eventId },
      },
      select: { userId: true },
      distinct: ['userId'],
    });

    return rows.map((row) => row.userId);
  }

  activeUsers(ids: string[]) {
    return this.prisma.user.findMany({
      where: { id: { in: ids }, status: UserStatus.ACTIVE, deletedAt: null },
      select: { id: true, email: true, firstName: true },
    });
  }
}

export const CANCELLED_AUDIENCE = (
  eventId: string,
  cancelledAt: Date,
): Prisma.BookingWhereInput => ({
  eventId,
  status: BookingStatus.CANCELLED,
  cancelledAt,
});

export const REMINDER_AUDIENCE = (
  eventId: string,
): Prisma.BookingWhereInput => ({
  eventId,
  status: BookingStatus.CONFIRMED,
});

export { NotificationType };
