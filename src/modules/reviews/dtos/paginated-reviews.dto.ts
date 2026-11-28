import { ObjectType } from '@nestjs/graphql';
import { Paginated } from '../../../common/dtos/paginated.dto';
import { ManagedReviewDto } from './managed-review.dto';
import { ReviewDto } from './review.dto';

@ObjectType()
export class PaginatedReviewsDto extends Paginated(ReviewDto) {}

@ObjectType()
export class PaginatedManagedReviewsDto extends Paginated(ManagedReviewDto) {}
