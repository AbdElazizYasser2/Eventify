import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import {
  PAYMENT_REFUND_QUEUE,
  PaymentRefundJob,
} from './helpers/payments.constants';
import { PaymentsRefundService } from './services/payments-refund.service';

@Processor(PAYMENT_REFUND_QUEUE)
export class PaymentRefundProcessor extends WorkerHost {
  constructor(private readonly refunds: PaymentsRefundService) {
    super();
  }

  async process(job: Job<{ paymentId?: string }>): Promise<void> {
    switch (job.name) {
      case PaymentRefundJob.REFUND:
        if (job.data.paymentId) {
          await this.refunds.refund(job.data.paymentId);
        }
        return;
      case PaymentRefundJob.SWEEP:
        await this.refunds.sweep();
        return;
    }
  }
}
