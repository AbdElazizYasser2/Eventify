import { Field, ID, ObjectType } from '@nestjs/graphql';
import { TicketStatus } from '../../../generated/prisma/enums';

@ObjectType()
export class TicketDto {
  @Field(() => ID)
  id: string;

  @Field()
  ticketCode: string;

  @Field(() => TicketStatus)
  status: TicketStatus;

  @Field(() => String, { nullable: true })
  attendeeName?: string | null;

  @Field(() => String, { nullable: true })
  attendeeEmail?: string | null;

  @Field(() => Date, { nullable: true })
  checkedInAt?: Date | null;

  @Field(() => Date)
  createdAt: Date;

  @Field(() => ID)
  eventId: string;

  @Field()
  eventTitle: string;

  @Field(() => Date)
  eventStartDate: Date;

  @Field(() => Date)
  eventEndDate: Date;

  @Field()
  eventTimezone: string;

  @Field()
  ticketTypeName: string;

  @Field(() => ID)
  bookingId: string;

  @Field()
  bookingNumber: string;
}
