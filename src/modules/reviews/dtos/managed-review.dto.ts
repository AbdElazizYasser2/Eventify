import { Field, ID, ObjectType } from '@nestjs/graphql';
import { ReviewDto } from './review.dto';

@ObjectType()
export class ManagedReviewDto extends ReviewDto {
  @Field(() => ID)
  userId: string;

  @Field()
  isVisible: boolean;
}
