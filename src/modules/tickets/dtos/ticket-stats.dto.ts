import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class TicketStatsDto {
  @Field(() => Int)
  total: number;

  @Field(() => Int)
  valid: number;

  @Field(() => Int)
  used: number;

  @Field(() => Int)
  cancelled: number;

  @Field(() => Int)
  expired: number;
}
