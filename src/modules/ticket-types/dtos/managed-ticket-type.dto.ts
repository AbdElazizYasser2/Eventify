import { Field, Int, ObjectType } from '@nestjs/graphql';
import { TicketTypeDto } from './ticket-type.dto';

@ObjectType()
export class ManagedTicketTypeDto extends TicketTypeDto {
  @Field(() => Int)
  quantity: number;

  @Field(() => Int)
  sold: number;

  @Field()
  isActive: boolean;

  @Field(() => Date)
  createdAt: Date;

  @Field(() => Date)
  updatedAt: Date;
}
