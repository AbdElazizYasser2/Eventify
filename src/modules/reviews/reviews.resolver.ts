import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Throttle } from '@nestjs/throttler';
import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationArgs } from '../../common/dtos/pagination-args.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { UserRole } from '../../generated/prisma/enums';
import { CreateReviewDto } from './dtos/create-review.dto';
import { ManagedReviewDto } from './dtos/managed-review.dto';
import {
  PaginatedManagedReviewsDto,
  PaginatedReviewsDto,
} from './dtos/paginated-reviews.dto';
import { ReviewSummaryDto } from './dtos/review-summary.dto';
import { ReviewDto } from './dtos/review.dto';
import {
  AdminReviewsFilterDto,
  ReviewsFilterDto,
} from './dtos/reviews-filter.dto';
import { UpdateReviewDto } from './dtos/update-review.dto';
import { ReviewsService } from './reviews.service';

@Resolver(() => ReviewDto)
export class ReviewsResolver {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Query(() => PaginatedReviewsDto)
  eventReviews(
    @Args('eventId', ParseIdPipe) eventId: string,
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => ReviewsFilterDto, nullable: true })
    filter?: ReviewsFilterDto,
  ) {
    return this.reviewsService.findByEvent(eventId, pagination, filter);
  }

  @Query(() => ReviewSummaryDto)
  eventReviewSummary(@Args('eventId', ParseIdPipe) eventId: string) {
    return this.reviewsService.summary(eventId);
  }

  @Query(() => ManagedReviewDto, { nullable: true })
  @Auth()
  myReview(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
  ) {
    return this.reviewsService.findMine(user.id, eventId);
  }

  @Query(() => PaginatedManagedReviewsDto)
  @Auth()
  myReviews(
    @CurrentUser() user: AuthenticatedUser,
    @Args() pagination: PaginationArgs,
  ) {
    return this.reviewsService.findAllMine(user.id, pagination);
  }

  @Query(() => Boolean)
  @Auth()
  canReviewEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
  ) {
    return this.reviewsService.canReview(user.id, eventId);
  }

  @Mutation(() => ManagedReviewDto)
  @Auth()
  @Throttle({ short: { ttl: 60_000, limit: 5 } })
  createReview(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
    @Args('input') input: CreateReviewDto,
  ) {
    return this.reviewsService.create(user.id, eventId, input);
  }

  @Mutation(() => ManagedReviewDto)
  @Auth()
  updateMyReview(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
    @Args('input') input: UpdateReviewDto,
  ) {
    return this.reviewsService.update(user.id, id, input);
  }

  @Mutation(() => String)
  @Auth()
  deleteMyReview(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.reviewsService.remove(user.id, id);
  }

  @Query(() => PaginatedManagedReviewsDto)
  @Auth(UserRole.ADMIN)
  adminReviews(
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => AdminReviewsFilterDto, nullable: true })
    filter?: AdminReviewsFilterDto,
  ) {
    return this.reviewsService.findAllForAdmin(pagination, filter);
  }

  @Mutation(() => ManagedReviewDto)
  @Auth(UserRole.ADMIN)
  moderateReview(
    @Args('id', ParseIdPipe) id: string,
    @Args('isVisible', { type: () => Boolean }) isVisible: boolean,
  ) {
    return this.reviewsService.moderate(id, isVisible);
  }
}
