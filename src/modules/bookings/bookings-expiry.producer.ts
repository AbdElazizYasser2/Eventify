import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import type { Queue } from 'bullmq';
import {
  BOOKING_EXPIRY_QUEUE,
  BookingExpiryJob,
  SWEEP_EVERY_MS,
  SWEEP_SCHEDULER_ID,
} from './helpers/bookings.constants';

@Injectable()
export class BookingExpiryProducer implements OnModuleInit {
  private readonly logger = new Logger(BookingExpiryProducer.name);

  constructor(
    @InjectQueue(BOOKING_EXPIRY_QUEUE) private readonly queue: Queue,
  ) {}

  async onModuleInit() {
    try {
      await this.queue.upsertJobScheduler(
        SWEEP_SCHEDULER_ID,
        { every: SWEEP_EVERY_MS },
        {
          name: BookingExpiryJob.SWEEP,
          opts: { removeOnComplete: true, removeOnFail: 50 },
        },
      );
    } catch (err) {
      this.logger.error('Failed to register the expiry sweeper', err);
    }
  }

  async schedule(bookingId: string, expiresAt: Date): Promise<void> {
    await this.queue.add(
      BookingExpiryJob.EXPIRE,
      { bookingId },
      {
        jobId: `expire-${bookingId}`,
        delay: Math.max(0, expiresAt.getTime() - Date.now()),
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: true,
        removeOnFail: 100,
      },
    );
  }
}
