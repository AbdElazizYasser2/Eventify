import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Throttle } from '@nestjs/throttler';
import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { PaymentCheckoutDto } from './dtos/payment-checkout.dto';
import { PaymentDto } from './dtos/payment.dto';
import { PaymentsService } from './payments.service';

@Resolver(() => PaymentDto)
export class PaymentsResolver {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Mutation(() => PaymentCheckoutDto)
  @Auth()
  @Throttle({ short: { ttl: 60_000, limit: 5 } })
  initiatePayment(
    @CurrentUser() user: AuthenticatedUser,
    @Args('bookingId', ParseIdPipe) bookingId: string,
  ) {
    return this.paymentsService.initiate(user.id, bookingId);
  }

  @Query(() => [PaymentDto])
  @Auth()
  bookingPayments(
    @CurrentUser() user: AuthenticatedUser,
    @Args('bookingId', ParseIdPipe) bookingId: string,
  ) {
    return this.paymentsService.findForBooking(user.id, bookingId);
  }
}
