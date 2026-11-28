import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ReviewMessages } from '../../../common/constants/messages.constant';
import { hasPrismaCode } from '../../../common/utils/prisma-error.util';
import { EventStatus, UserStatus } from '../../../generated/prisma/enums';
import { CreateReviewDto } from '../dtos/create-review.dto';
import { UpdateReviewDto } from '../dtos/update-review.dto';
import { REVIEW_WINDOW_MS } from '../helpers/reviews.constants';
import type { ReviewBlock } from '../helpers/reviews.types';
import { throwForBlock, toManagedView } from '../helpers/reviews.utils';
import { ReviewsRepository } from '../reviews.repository';

@Injectable()
export class ReviewsManagementService {
  constructor(private readonly reviewsRepository: ReviewsRepository) {}

  async create(userId: string, eventId: string, dto: CreateReviewDto) {
    const block = await this.checkEligibility(userId, eventId);

    if (block) {
      throwForBlock(block);
    }

    try {
      const review = await this.reviewsRepository.create({
        userId,
        eventId,
        rating: dto.rating,
        comment: dto.comment?.trim() || null,
      });

      return toManagedView(review);
    } catch (error) {
      if (hasPrismaCode(error, 'P2002')) {
        throw new ConflictException(ReviewMessages.ALREADY_REVIEWED);
      }
      throw error;
    }
  }

  async update(userId: string, id: string, dto: UpdateReviewDto) {
    const data: { rating?: number; comment?: string | null } = {};

    if (dto.rating !== undefined && dto.rating !== null) {
      data.rating = dto.rating;
    }

    if (dto.comment !== undefined) {
      data.comment = dto.comment?.trim() || null;
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(ReviewMessages.NOTHING_TO_UPDATE);
    }

    try {
      return toManagedView(
        await this.reviewsRepository.update(userId, id, data),
      );
    } catch (error) {
      if (hasPrismaCode(error, 'P2025')) {
        throw new NotFoundException(ReviewMessages.NOT_FOUND);
      }
      throw error;
    }
  }

  async remove(userId: string, id: string): Promise<string> {
    const removed = await this.reviewsRepository.deleteOwned(userId, id);

    if (!removed) {
      throw new NotFoundException(ReviewMessages.NOT_FOUND);
    }

    return ReviewMessages.DELETED;
  }

  async canReview(userId: string, eventId: string): Promise<boolean> {
    if (await this.checkEligibility(userId, eventId)) {
      return false;
    }

    const existing = await this.reviewsRepository.findByUserAndEvent(
      userId,
      eventId,
    );

    return existing === null;
  }

  async moderate(id: string, isVisible: boolean) {
    try {
      return toManagedView(
        await this.reviewsRepository.setVisibility(id, isVisible),
      );
    } catch (error) {
      if (hasPrismaCode(error, 'P2025')) {
        throw new NotFoundException(ReviewMessages.NOT_FOUND);
      }
      throw error;
    }
  }

  private async checkEligibility(
    userId: string,
    eventId: string,
  ): Promise<ReviewBlock | null> {
    const user = await this.reviewsRepository.findUserStatus(userId);

    if (!user || user.status !== UserStatus.ACTIVE) {
      return 'ACCOUNT_INACTIVE';
    }

    const event = await this.reviewsRepository.findEvent(eventId);

    if (
      !event ||
      (event.status !== EventStatus.PUBLISHED &&
        event.status !== EventStatus.COMPLETED)
    ) {
      return 'EVENT_UNAVAILABLE';
    }

    const now = Date.now();

    if (event.endDate.getTime() > now) {
      return 'EVENT_NOT_ENDED';
    }

    if (now - event.endDate.getTime() > REVIEW_WINDOW_MS) {
      return 'WINDOW_CLOSED';
    }

    if (!(await this.reviewsRepository.hasAttended(userId, eventId))) {
      return 'NOT_ATTENDED';
    }

    return null;
  }
}
