import { Field, Float, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class RatingCountDto {
  @Field(() => Int)
  rating: number;

  @Field(() => Int)
  count: number;
}

@ObjectType()
export class ReviewSummaryDto {
  @Field(() => Float, { nullable: true })
  averageRating?: number | null;

  @Field(() => Int)
  totalReviews: number;

  @Field(() => [RatingCountDto])
  ratingCounts: RatingCountDto[];
}
