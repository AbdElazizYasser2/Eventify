import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client';
import { TicketStatus } from '../../generated/prisma/enums';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { REVIEW_INCLUDE } from './helpers/reviews.constants';

@Injectable()
export class ReviewsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(params: {
    where: Prisma.ReviewWhereInput;
    skip: number;
    take: number;
  }) {
    return this.prisma.review.findMany({
      ...params,
      include: REVIEW_INCLUDE,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
  }

  count(where: Prisma.ReviewWhereInput) {
    return this.prisma.review.count({ where });
  }

  findByUserAndEvent(userId: string, eventId: string) {
    return this.prisma.review.findUnique({
      where: { userId_eventId: { userId, eventId } },
      include: REVIEW_INCLUDE,
    });
  }

  findOwned(userId: string, id: string) {
    return this.prisma.review.findFirst({
      where: { id, userId },
      select: { id: true },
    });
  }

  groupRatings(eventId: string) {
    return this.prisma.review.groupBy({
      by: ['rating'],
      where: { eventId, isVisible: true },
      _count: { _all: true },
    });
  }

  findUserStatus(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { status: true },
    });
  }

  findEvent(eventId: string) {
    return this.prisma.event.findFirst({
      where: { id: eventId, deletedAt: null },
      select: { status: true, endDate: true },
    });
  }

  async hasAttended(userId: string, eventId: string): Promise<boolean> {
    const ticket = await this.prisma.ticket.findFirst({
      where: {
        eventId,
        status: TicketStatus.USED,
        bookingItem: { booking: { userId } },
      },
      select: { id: true },
    });

    return ticket !== null;
  }

  create(data: Prisma.ReviewUncheckedCreateInput) {
    return this.prisma.review.create({ data, include: REVIEW_INCLUDE });
  }

  update(userId: string, id: string, data: Prisma.ReviewUncheckedUpdateInput) {
    return this.prisma.review.update({
      where: { id, userId },
      data,
      include: REVIEW_INCLUDE,
    });
  }

  async deleteOwned(userId: string, id: string): Promise<boolean> {
    const result = await this.prisma.review.deleteMany({
      where: { id, userId },
    });

    return result.count === 1;
  }

  setVisibility(id: string, isVisible: boolean) {
    return this.prisma.review.update({
      where: { id },
      data: { isVisible },
      include: REVIEW_INCLUDE,
    });
  }
}
