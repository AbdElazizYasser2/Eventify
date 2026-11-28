import { Injectable } from '@nestjs/common';
import type { PaginationParams } from '../../../common/interfaces/pagination.interface';
import {
  buildPaginatedResult,
  getSkipTake,
} from '../../../common/utils/pagination.util';
import type { Prisma } from '../../../generated/prisma/client';
import { EventsService } from '../../events/events.service';
import {
  AdminReviewsFilterDto,
  ReviewsFilterDto,
} from '../dtos/reviews-filter.dto';
import {
  buildSummary,
  toManagedView,
  toPublicView,
} from '../helpers/reviews.utils';
import { ReviewsRepository } from '../reviews.repository';

@Injectable()
export class ReviewsQueryService {
  constructor(
    private readonly reviewsRepository: ReviewsRepository,
    private readonly eventsService: EventsService,
  ) {}

  async findByEvent(
    eventId: string,
    pagination: PaginationParams,
    filter?: ReviewsFilterDto,
  ) {
    await this.eventsService.findOne(eventId);

    const where: Prisma.ReviewWhereInput = {
      eventId,
      isVisible: true,
      ...(filter?.rating ? { rating: filter.rating } : {}),
    };

    const [items, total] = await Promise.all([
      this.reviewsRepository.findMany({ where, ...getSkipTake(pagination) }),
      this.reviewsRepository.count(where),
    ]);

    return buildPaginatedResult(items.map(toPublicView), total, pagination);
  }

  async summary(eventId: string) {
    await this.eventsService.findOne(eventId);

    const rows = await this.reviewsRepository.groupRatings(eventId);

    return buildSummary(
      new Map(rows.map((row) => [row.rating, row._count._all])),
    );
  }

  async findMine(userId: string, eventId: string) {
    const review = await this.reviewsRepository.findByUserAndEvent(
      userId,
      eventId,
    );

    return review ? toManagedView(review) : null;
  }

  async findAllMine(userId: string, pagination: PaginationParams) {
    const where: Prisma.ReviewWhereInput = { userId };

    const [items, total] = await Promise.all([
      this.reviewsRepository.findMany({ where, ...getSkipTake(pagination) }),
      this.reviewsRepository.count(where),
    ]);

    return buildPaginatedResult(items.map(toManagedView), total, pagination);
  }

  async findAllForAdmin(
    pagination: PaginationParams,
    filter?: AdminReviewsFilterDto,
  ) {
    const where: Prisma.ReviewWhereInput = {
      ...(filter?.isVisible !== undefined
        ? { isVisible: filter.isVisible }
        : {}),
      ...(filter?.eventId ? { eventId: filter.eventId } : {}),
    };

    const [items, total] = await Promise.all([
      this.reviewsRepository.findMany({ where, ...getSkipTake(pagination) }),
      this.reviewsRepository.count(where),
    ]);

    return buildPaginatedResult(items.map(toManagedView), total, pagination);
  }
}
