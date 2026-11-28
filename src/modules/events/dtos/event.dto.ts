import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import { EventStatus, EventVisibility } from '../../../generated/prisma/enums';

@ObjectType()
export class EventDto {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  organizerId: string;

  @Field(() => ID)
  categoryId: string;

  @Field(() => ID)
  venueId: string;

  @Field()
  title: string;

  @Field()
  slug: string;

  @Field()
  description: string;

  @Field(() => String, { nullable: true })
  summary?: string | null;

  @Field(() => String, { nullable: true })
  coverImage?: string | null;

  @Field(() => [String])
  images: string[];

  @Field(() => Date)
  startDate: Date;

  @Field(() => Date)
  endDate: Date;

  @Field()
  timezone: string;

  @Field(() => Date, { nullable: true })
  registrationOpensAt?: Date | null;

  @Field(() => Date, { nullable: true })
  registrationClosesAt?: Date | null;

  @Field(() => EventStatus)
  status: EventStatus;

  @Field(() => EventVisibility)
  visibility: EventVisibility;

  @Field(() => Int, { nullable: true })
  maxAttendees?: number | null;

  @Field(() => Int, { nullable: true })
  minAge?: number | null;

  @Field(() => Date, { nullable: true })
  publishedAt?: Date | null;

  @Field(() => Date, { nullable: true })
  cancelledAt?: Date | null;

  @Field(() => String, { nullable: true })
  cancellationReason?: string | null;

  @Field(() => Date)
  createdAt: Date;

  @Field(() => Date)
  updatedAt: Date;
}
