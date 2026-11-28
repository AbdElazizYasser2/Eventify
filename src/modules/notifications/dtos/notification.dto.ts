import { Field, ID, ObjectType } from '@nestjs/graphql';
import { NotificationType } from '../../../generated/prisma/enums';

@ObjectType()
export class NotificationDto {
  @Field(() => ID)
  id: string;

  @Field(() => NotificationType)
  type: NotificationType;

  @Field()
  title: string;

  @Field()
  message: string;

  @Field()
  isRead: boolean;

  @Field(() => Date, { nullable: true })
  readAt?: Date | null;

  @Field(() => Date)
  createdAt: Date;

  @Field(() => ID, { nullable: true })
  eventId?: string | null;

  @Field(() => ID, { nullable: true })
  bookingId?: string | null;
}
