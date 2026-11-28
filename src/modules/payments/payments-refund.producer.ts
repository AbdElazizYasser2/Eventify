import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import type { Queue } from 'bullmq';
import {
  PAYMENT_REFUND_QUEUE,
  PaymentRefundJob,
  REFUND_SWEEP_EVERY_MS,
  REFUND_SWEEP_ID,
} from './helpers/payments.constants';

@Injectable()
export class PaymentRefundProducer implements OnModuleInit {
  private readonly logger = new Logger(PaymentRefundProducer.name);

  constructor(
    @InjectQueue(PAYMENT_REFUND_QUEUE) private readonly queue: Queue,
  ) {}

  async onModuleInit() {
    try {
      await this.queue.upsertJobScheduler(
        REFUND_SWEEP_ID,
        { every: REFUND_SWEEP_EVERY_MS },
        {
          name: PaymentRefundJob.SWEEP,
          opts: { removeOnComplete: true, removeOnFail: 50 },
        },
      );
    } catch (err) {
      this.logger.error('Failed to register the refund sweeper', err);
    }
  }

  async schedule(paymentId: string): Promise<void> {
    await this.queue.add(
      PaymentRefundJob.REFUND,
      { paymentId },
      {
        jobId: `refund-${paymentId}`,
        attempts: 5,
        backoff: { type: 'exponential', delay: 30_000 },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
  }
}
