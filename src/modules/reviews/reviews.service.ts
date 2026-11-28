import { Injectable } from '@nestjs/common';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import { CreateReviewDto } from './dtos/create-review.dto';
import {
  AdminReviewsFilterDto,
  ReviewsFilterDto,
} from './dtos/reviews-filter.dto';
import { UpdateReviewDto } from './dtos/update-review.dto';
import { ReviewsManagementService } from './services/reviews-management.service';
import { ReviewsQueryService } from './services/reviews-query.service';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly queries: ReviewsQueryService,
    private readonly management: ReviewsManagementService,
  ) {}

  findByEvent(
    eventId: string,
    pagination: PaginationParams,
    filter?: ReviewsFilterDto,
  ) {
    return this.queries.findByEvent(eventId, pagination, filter);
  }

  summary(eventId: string) {
    return this.queries.summary(eventId);
  }

  findMine(userId: string, eventId: string) {
    return this.queries.findMine(userId, eventId);
  }

  findAllMine(userId: string, pagination: PaginationParams) {
    return this.queries.findAllMine(userId, pagination);
  }

  canReview(userId: string, eventId: string) {
    return this.management.canReview(userId, eventId);
  }

  create(userId: string, eventId: string, dto: CreateReviewDto) {
    return this.management.create(userId, eventId, dto);
  }

  update(userId: string, id: string, dto: UpdateReviewDto) {
    return this.management.update(userId, id, dto);
  }

  remove(userId: string, id: string) {
    return this.management.remove(userId, id);
  }

  findAllForAdmin(
    pagination: PaginationParams,
    filter?: AdminReviewsFilterDto,
  ) {
    return this.queries.findAllForAdmin(pagination, filter);
  }

  moderate(id: string, isVisible: boolean) {
    return this.management.moderate(id, isVisible);
  }
}
