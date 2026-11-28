import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isUUID } from 'class-validator';
import { hasPrismaCode } from '../../../common/utils/prisma-error.util';
import {
  BookingStatus,
  NotificationType,
} from '../../../generated/prisma/enums';
import { BookingsService } from '../../bookings/bookings.service';
import { NotificationsService } from '../../notifications/notifications.service';
import {
  verifyPaymobHmac,
  type PaymobTransaction,
} from '../gateway/paymob-hmac.util';
import { methodFromSource } from '../helpers/payments.utils';
import { PaymentsRepository } from '../payments.repository';
import { PaymentsRefundService } from './payments-refund.service';

@Injectable()
export class PaymentsWebhookService {
  private readonly logger = new Logger(PaymentsWebhookService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly paymentsRepository: PaymentsRepository,
    private readonly bookings: BookingsService,
    private readonly refunds: PaymentsRefundService,
    private readonly notifications: NotificationsService,
  ) {}

  async handle(body: unknown, hmac: unknown): Promise<void> {
    const secret = this.config.get<string>('PAYMOB_HMAC_SECRET');

    if (!secret) {
      this.logger.error('PAYMOB_HMAC_SECRET is not configured');
      throw new ServiceUnavailableException();
    }

    const obj = (body as { obj?: PaymobTransaction } | null)?.obj;

    if (
      !obj ||
      typeof obj !== 'object' ||
      !verifyPaymobHmac(obj, hmac, secret)
    ) {
      throw new UnauthorizedException('Invalid signature');
    }

    if (
      obj.pending === true ||
      obj.is_refunded === true ||
      obj.is_refund === true ||
      obj.is_voided === true ||
      obj.is_void === true ||
      obj.has_parent_transaction === true
    ) {
      return;
    }

    const reference = obj.order?.merchant_order_id;
    const paymentId =
      typeof reference === 'string' ? reference.toLowerCase() : null;

    if (!paymentId || !isUUID(paymentId)) {
      this.logger.warn(
        `Paymob callback for transaction ${String(obj.id)} has no valid merchant_order_id`,
      );
      return;
    }

    if (obj.success === true) {
      await this.onSuccess(paymentId, obj);
    } else {
      const failed = await this.paymentsRepository.markFailed(
        paymentId,
        obj.data?.message ?? 'Payment failed',
      );

      if (failed && failed.bookingStatus === BookingStatus.PENDING) {
        await this.notifications.notify({
          userId: failed.userId,
          type: NotificationType.PAYMENT_FAILED,
          title: 'Payment failed',
          message:
            'Your payment could not be completed. You can try again before your booking expires.',
          data: { bookingId: failed.bookingId },
        });
      }
    }
  }

  private async onSuccess(paymentId: string, obj: PaymobTransaction) {
    const transactionId = String(obj.id);

    let outcome;

    try {
      outcome = await this.paymentsRepository.settleSuccess({
        paymentId,
        transactionId,
        amountCents: Number(obj.amount_cents),
        currency: String(obj.currency),
        method: methodFromSource(obj.source_data?.type),
      });
    } catch (error) {
      if (hasPrismaCode(error, 'P2002')) {
        this.logger.error(
          `Transaction ${transactionId} is already linked to another payment`,
        );
        return;
      }
      throw error;
    }

    switch (outcome.kind) {
      case 'CONFIRMED':
        if (outcome.issued) {
          await this.bookings.notifyConfirmed(outcome.bookingId);
        }
        return;
      case 'NEEDS_REFUND':
        this.logger.warn(
          `Payment ${outcome.paymentId} needs a refund (${outcome.reason})`,
        );
        await this.refunds.enqueue(outcome.paymentId);
        return;
      case 'UNKNOWN_PAYMENT':
        this.logger.error(
          `Money received for unknown payment ${paymentId} (transaction ${transactionId})`,
        );
        return;
      case 'AMOUNT_MISMATCH':
        this.logger.error(
          `Amount mismatch for payment ${paymentId} (transaction ${transactionId}), needs manual review`,
        );
        return;
      case 'ALREADY_PROCESSED':
        return;
    }
  }
}
