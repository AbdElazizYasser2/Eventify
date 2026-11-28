import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import {
  BOOKING_EXPIRY_QUEUE,
  BookingExpiryJob,
} from './helpers/bookings.constants';
import { BookingsLifecycleService } from './services/bookings-lifecycle.service';

@Processor(BOOKING_EXPIRY_QUEUE)
export class BookingExpiryProcessor extends WorkerHost {
  constructor(private readonly lifecycle: BookingsLifecycleService) {
    super();
  }

  async process(job: Job<{ bookingId?: string }>): Promise<void> {
    switch (job.name) {
      case BookingExpiryJob.EXPIRE:
        if (job.data.bookingId) {
          await this.lifecycle.expireOne(job.data.bookingId);
        }
        return;
      case BookingExpiryJob.SWEEP:
        await this.lifecycle.expireOverdue();
        return;
    }
  }
}
