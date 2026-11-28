import { Field, Float, ID, ObjectType } from '@nestjs/graphql';
import {
  PaymentMethod,
  TransactionStatus,
} from '../../../generated/prisma/enums';

@ObjectType()
export class AdminPaymentDto {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  bookingId: string;

  @Field()
  bookingNumber: string;

  @Field(() => ID)
  userId: string;

  @Field(() => String, { nullable: true })
  provider?: string | null;

  @Field(() => String, { nullable: true })
  transactionId?: string | null;

  @Field(() => PaymentMethod)
  paymentMethod: PaymentMethod;

  @Field(() => TransactionStatus)
  status: TransactionStatus;

  @Field(() => Float)
  amount: number;

  @Field()
  currency: string;

  @Field(() => Date, { nullable: true })
  paidAt?: Date | null;

  @Field(() => Date, { nullable: true })
  failedAt?: Date | null;

  @Field(() => Date, { nullable: true })
  refundedAt?: Date | null;

  @Field(() => String, { nullable: true })
  failureReason?: string | null;

  @Field(() => Date)
  createdAt: Date;
}
