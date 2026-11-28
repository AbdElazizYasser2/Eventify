import { Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import type { Prisma } from '../../generated/prisma/client';
import {
  BookingStatus,
  EventStatus,
  OrganizerStatus,
  TransactionStatus,
  UserStatus,
} from '../../generated/prisma/enums';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { USER_SELECT } from './helpers/users.constants';
import type { DeleteOutcome } from './helpers/users.types';

const TX_OPTIONS = { timeout: 10_000 };

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findProfile(id: string) {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: USER_SELECT,
    });
  }

  findForPassword(id: string) {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        email: true,
        firstName: true,
        status: true,
        passwordHash: true,
      },
    });
  }

  findForVerification(id: string) {
    return this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: { email: true, firstName: true, emailVerifiedAt: true },
    });
  }

  findMany(params: {
    where: Prisma.UserWhereInput;
    skip: number;
    take: number;
  }) {
    return this.prisma.user.findMany({
      ...params,
      select: USER_SELECT,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  count(where: Prisma.UserWhereInput) {
    return this.prisma.user.count({ where });
  }

  update(id: string, data: Prisma.UserUpdateInput) {
    return this.prisma.user.update({
      where: { id, deletedAt: null },
      data,
      select: USER_SELECT,
    });
  }

  async setPassword(id: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id, deletedAt: null },
      data: { passwordHash, resetToken: null, resetTokenExpiry: null },
    });
  }

  async markEmailVerified(id: string): Promise<void> {
    await this.prisma.user.updateMany({
      where: { id, deletedAt: null, emailVerifiedAt: null },
      data: { emailVerifiedAt: new Date() },
    });
  }

  setStatus(id: string, status: UserStatus) {
    return this.prisma.user.update({
      where: { id, deletedAt: null },
      data: { status },
      select: USER_SELECT,
    });
  }

  anonymize(userId: string): Promise<DeleteOutcome> {
    return this.prisma.$transaction(async (tx): Promise<DeleteOutcome> => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM users
        WHERE id = ${userId}::uuid AND "deletedAt" IS NULL
        FOR UPDATE`;

      if (locked.length === 0) {
        return 'NOT_FOUND';
      }

      const now = new Date();

      const activeBookings = await tx.booking.count({
        where: {
          userId,
          OR: [
            {
              status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
              event: { endDate: { gt: now } },
            },
            {
              status: { in: [BookingStatus.CANCELLED, BookingStatus.EXPIRED] },
              payments: { some: { status: TransactionStatus.SUCCESS } },
            },
          ],
        },
      });

      if (activeBookings > 0) {
        return 'HAS_BOOKINGS';
      }

      const activeEvents = await tx.event.count({
        where: {
          organizer: { userId },
          deletedAt: null,
          status: { in: [EventStatus.PENDING, EventStatus.PUBLISHED] },
          endDate: { gt: now },
        },
      });

      if (activeEvents > 0) {
        return 'HAS_EVENTS';
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          firstName: 'Deleted',
          lastName: 'User',
          email: `deleted-${userId}@deleted.invalid`,
          passwordHash: randomBytes(32).toString('hex'),
          phone: null,
          avatar: null,
          bio: null,
          status: UserStatus.INACTIVE,
          resetToken: null,
          resetTokenExpiry: null,
          deletedAt: now,
        },
      });

      await tx.notification.deleteMany({ where: { userId } });
      await tx.eventFavorite.deleteMany({ where: { userId } });

      await tx.organizer.updateMany({
        where: {
          userId,
          status: { in: [OrganizerStatus.APPROVED, OrganizerStatus.PENDING] },
        },
        data: { status: OrganizerStatus.SUSPENDED },
      });

      return 'DELETED';
    }, TX_OPTIONS);
  }
}
