import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
export class FavoritesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(params: {
    where: Prisma.EventFavoriteWhereInput;
    skip: number;
    take: number;
  }) {
    return this.prisma.eventFavorite.findMany({
      ...params,
      include: { event: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  count(where: Prisma.EventFavoriteWhereInput) {
    return this.prisma.eventFavorite.count({ where });
  }

  countByEvent(eventId: string) {
    return this.prisma.eventFavorite.count({ where: { eventId } });
  }

  async exists(userId: string, eventId: string): Promise<boolean> {
    const favorite = await this.prisma.eventFavorite.findUnique({
      where: { userId_eventId: { userId, eventId } },
      select: { id: true },
    });

    return favorite !== null;
  }

  async findFavoritedIds(
    userId: string,
    eventIds: string[],
  ): Promise<string[]> {
    const rows = await this.prisma.eventFavorite.findMany({
      where: { userId, eventId: { in: eventIds } },
      select: { eventId: true },
    });

    return rows.map((row) => row.eventId);
  }

  findUserStatus(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { status: true },
    });
  }

  async add(userId: string, eventId: string): Promise<void> {
    await this.prisma.eventFavorite.createMany({
      data: [{ userId, eventId }],
      skipDuplicates: true,
    });
  }

  async remove(userId: string, eventId: string): Promise<void> {
    await this.prisma.eventFavorite.deleteMany({ where: { userId, eventId } });
  }
}
