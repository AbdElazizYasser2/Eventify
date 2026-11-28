import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { BookingsRepository } from '../bookings.repository';
import { OVERDUE_BATCH_SIZE } from '../helpers/bookings.constants';
import { toBookingView, unwrapBooking } from '../helpers/bookings.utils';
import { BookingsMailService } from './bookings-mail.service';

@Injectable()
export class BookingsLifecycleService {
  private readonly logger = new Logger(BookingsLifecycleService.name);

  constructor(
    private readonly bookingsRepository: BookingsRepository,
    private readonly mail: BookingsMailService,
  ) {}

  async cancelMine(userId: string, id: string) {
    const booking = unwrapBooking(
      await this.bookingsRepository.cancelPending(userId, id),
    );

    return toBookingView(booking);
  }

  async confirm(bookingId: string) {
    const { booking, issued } = unwrapBooking(
      await this.bookingsRepository.confirm(bookingId),
    );

    if (issued) {
      await this.mail.queueConfirmation(booking.id);
    }

    return toBookingView(booking);
  }

  async expireOne(bookingId: string): Promise<boolean> {
    const expired = await this.bookingsRepository.expire(bookingId);

    if (expired) {
      this.logger.log(`Booking ${bookingId} expired, stock released`);
    }

    return expired;
  }

  async expireOverdue(): Promise<number> {
    const overdue =
      await this.bookingsRepository.findOverdueIds(OVERDUE_BATCH_SIZE);

    let expired = 0;

    for (const { id } of overdue) {
      try {
        if (await this.expireOne(id)) {
          expired++;
        }
      } catch (err) {
        this.logger.error(`Failed to expire booking ${id}`, err);
      }
    }

    return expired;
  }

  confirmWithin(tx: Prisma.TransactionClient, bookingId: string) {
    return this.bookingsRepository.confirmWithin(tx, bookingId);
  }

  notifyConfirmed(bookingId: string) {
    return this.mail.queueConfirmation(bookingId);
  }
}
