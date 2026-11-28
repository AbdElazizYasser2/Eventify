import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class BookingItemDto {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  ticketTypeId: string;

  @Field()
  ticketTypeName: string;

  @Field(() => Int)
  quantity: number;

  @Field(() => Float)
  unitPrice: number;

  @Field(() => Float)
  subtotal: number;
}
