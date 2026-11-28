import { Field, Float, ID, Int, ObjectType } from '@nestjs/graphql';
import { BookingStatus, PaymentStatus } from '../../../generated/prisma/enums';

@ObjectType()
export class AdminBookingDto {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  userId: string;

  @Field()
  userEmail: string;

  @Field(() => ID)
  eventId: string;

  @Field()
  eventTitle: string;

  @Field()
  bookingNumber: string;

  @Field(() => BookingStatus)
  status: BookingStatus;

  @Field(() => PaymentStatus)
  paymentStatus: PaymentStatus;

  @Field(() => Float)
  totalAmount: number;

  @Field()
  currency: string;

  @Field(() => Int)
  itemsCount: number;

  @Field(() => Date, { nullable: true })
  expiresAt?: Date | null;

  @Field(() => Date, { nullable: true })
  confirmedAt?: Date | null;

  @Field(() => Date, { nullable: true })
  cancelledAt?: Date | null;

  @Field(() => Date)
  createdAt: Date;
}
