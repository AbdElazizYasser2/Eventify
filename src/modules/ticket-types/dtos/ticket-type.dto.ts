import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class TicketTypeDto {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  eventId: string;

  @Field()
  name: string;

  @Field(() => String, { nullable: true })
  description?: string | null;

  @Field(() => Float)
  price: number;

  @Field()
  currency: string;

  @Field(() => Int)
  available: number;

  @Field(() => Date, { nullable: true })
  saleStartsAt?: Date | null;

  @Field(() => Date, { nullable: true })
  saleEndsAt?: Date | null;

  @Field()
  isOnSale: boolean;
}
