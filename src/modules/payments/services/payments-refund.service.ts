import { Inject, Injectable, Logger } from '@nestjs/common';
import { NotificationType } from '../../notifications/notifications.repository';
import { NotificationsService } from '../../notifications/notifications.service';
import type { PaymentGateway } from '../gateway/payment-gateway.interface';
import { PAYMENT_GATEWAY } from '../gateway/payment-gateway.interface';
import { REFUND_BATCH_SIZE } from '../helpers/payments.constants';
import { toCents } from '../helpers/payments.utils';
import { PaymentRefundProducer } from '../payments-refund.producer';
import { PaymentsRepository } from '../payments.repository';

@Injectable()
export class PaymentsRefundService {
  private readonly logger = new Logger(PaymentsRefundService.name);

  constructor(
    private readonly paymentsRepository: PaymentsRepository,
    private readonly producer: PaymentRefundProducer,
    private readonly notifications: NotificationsService,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  async enqueue(paymentId: string): Promise<void> {
    try {
      await this.producer.schedule(paymentId);
    } catch (err) {
      this.logger.error(`Failed to queue refund for ${paymentId}`, err);
    }
  }

  async refund(paymentId: string): Promise<boolean> {
    const payment = await this.paymentsRepository.findRefundable(paymentId);

    if (!payment?.transactionId) {
      return false;
    }

    await this.gateway.refund({
      transactionId: payment.transactionId,
      amountCents: toCents(payment.amount),
    });

    const done = await this.paymentsRepository.markRefunded(paymentId);

    if (done) {
      this.logger.log(`Payment ${paymentId} refunded`);

      await this.notifications.notify({
        userId: payment.booking.userId,
        type: NotificationType.SYSTEM,
        title: 'Refund issued',
        message: `Your payment for booking ${payment.booking.bookingNumber} was refunded. It may take a few days to appear in your account.`,
        data: { bookingId: payment.bookingId },
      });
    }

    return done;
  }

  async sweep(): Promise<number> {
    const ids =
      await this.paymentsRepository.findNeedingRefund(REFUND_BATCH_SIZE);

    for (const id of ids) {
      await this.enqueue(id);
    }

    return ids.length;
  }
}
