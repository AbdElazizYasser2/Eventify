import { Field, Float, ID, ObjectType } from '@nestjs/graphql';
import { BookingStatus, PaymentStatus } from '../../../generated/prisma/enums';
import { BookingItemDto } from './booking-item.dto';

@ObjectType()
export class BookingDto {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  userId: string;

  @Field(() => ID)
  eventId: string;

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

  @Field(() => Date, { nullable: true })
  expiresAt?: Date | null;

  @Field(() => Date, { nullable: true })
  confirmedAt?: Date | null;

  @Field(() => Date, { nullable: true })
  cancelledAt?: Date | null;

  @Field(() => [BookingItemDto])
  items: BookingItemDto[];

  @Field(() => Date)
  createdAt: Date;

  @Field(() => Date)
  updatedAt: Date;
}
