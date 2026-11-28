import { Field, ID, ObjectType } from '@nestjs/graphql';
import { TicketStatus } from '../../../generated/prisma/enums';

@ObjectType()
export class ManagedTicketDto {
  @Field(() => ID)
  id: string;

  @Field(() => TicketStatus)
  status: TicketStatus;

  @Field(() => String, { nullable: true })
  attendeeName?: string | null;

  @Field(() => String, { nullable: true })
  attendeeEmail?: string | null;

  @Field(() => Date, { nullable: true })
  checkedInAt?: Date | null;

  @Field()
  ticketTypeName: string;

  @Field()
  bookingNumber: string;

  @Field(() => Date)
  createdAt: Date;
}
