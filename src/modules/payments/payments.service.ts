import { Injectable } from '@nestjs/common';
import { toPaymentView } from './helpers/payments.utils';
import { PaymentsRepository } from './payments.repository';
import { PaymentsCheckoutService } from './services/payments-checkout.service';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly checkout: PaymentsCheckoutService,
    private readonly paymentsRepository: PaymentsRepository,
  ) {}

  initiate(userId: string, bookingId: string) {
    return this.checkout.initiate(userId, bookingId);
  }

  async findForBooking(userId: string, bookingId: string) {
    const payments = await this.paymentsRepository.findForBooking(
      userId,
      bookingId,
    );

    return payments.map(toPaymentView);
  }
}
