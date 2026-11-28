import {
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PaymentMessages } from '../../../common/constants/messages.constant';
import type { PaymentGateway } from '../gateway/payment-gateway.interface';
import { PAYMENT_GATEWAY } from '../gateway/payment-gateway.interface';
import { GATEWAY_ERROR_REASON } from '../helpers/payments.constants';
import { toCents, unwrapPayment } from '../helpers/payments.utils';
import { PaymentsRepository } from '../payments.repository';

@Injectable()
export class PaymentsCheckoutService {
  private readonly logger = new Logger(PaymentsCheckoutService.name);

  constructor(
    private readonly paymentsRepository: PaymentsRepository,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  async initiate(userId: string, bookingId: string) {
    const { payment, booking } = unwrapPayment(
      await this.paymentsRepository.reserveAttempt(userId, bookingId),
    );

    try {
      const { checkoutUrl } = await this.gateway.createCheckout({
        paymentId: payment.id,
        amountCents: toCents(payment.amount),
        currency: payment.currency,
        items: booking.items.map((item) => ({
          name: item.ticketType.name,
          unitAmountCents: toCents(item.unitPrice),
          quantity: item.quantity,
        })),
        customer: {
          firstName: booking.user.firstName,
          lastName: booking.user.lastName,
          email: booking.user.email,
          phone: booking.user.phone,
        },
      });

      return {
        paymentId: payment.id,
        checkoutUrl,
        expiresAt: booking.expiresAt,
      };
    } catch (error) {
      this.logger.error(
        `Failed to create checkout for payment ${payment.id}`,
        error instanceof Error ? error.message : String(error),
      );

      await this.paymentsRepository.markFailed(
        payment.id,
        GATEWAY_ERROR_REASON,
      );

      throw new ServiceUnavailableException(
        PaymentMessages.GATEWAY_UNAVAILABLE,
      );
    }
  }
}
