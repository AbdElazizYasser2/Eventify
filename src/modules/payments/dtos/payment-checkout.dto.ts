import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class PaymentCheckoutDto {
  @Field(() => ID)
  paymentId: string;

  @Field()
  checkoutUrl: string;

  @Field(() => Date, { nullable: true })
  expiresAt?: Date | null;
}
