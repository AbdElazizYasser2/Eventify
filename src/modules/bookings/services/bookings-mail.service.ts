import { Injectable, Logger } from '@nestjs/common';
import { NotificationType } from '../../../generated/prisma/enums';
import { bookingConfirmedTemplate } from '../../../infrastructure/mails/templates/booking-confirmed.template';
import { SendEmailProducer } from '../../../infrastructure/queues/send-email.producer';
import { SendEmailJob } from '../../../infrastructure/queues/send-email.queue';
import { NotificationsService } from '../../notifications/notifications.service';
import { BookingsRepository } from '../bookings.repository';

@Injectable()
export class BookingsMailService {
  private readonly logger = new Logger(BookingsMailService.name);

  constructor(
    private readonly bookingsRepository: BookingsRepository,
    private readonly emailProducer: SendEmailProducer,
    private readonly notifications: NotificationsService,
  ) {}

  async queueConfirmation(bookingId: string): Promise<void> {
    try {
      const booking = await this.bookingsRepository.findForEmail(bookingId);

      if (!booking) {
        return;
      }

      await this.notifications.notify({
        userId: booking.userId,
        type: NotificationType.BOOKING_CONFIRMED,
        title: 'Booking confirmed',
        message: `Your booking ${booking.bookingNumber} for "${booking.event.title}" is confirmed.`,
        data: { bookingId: booking.id, eventId: booking.eventId },
      });

      await this.emailProducer.send(SendEmailJob.BOOKING_CONFIRMED, {
        to: booking.user.email,
        subject: `Booking confirmed: ${booking.event.title}`.replace(
          /[\r\n]+/g,
          ' ',
        ),
        html: bookingConfirmedTemplate({
          name: booking.user.firstName,
          eventTitle: booking.event.title,
          bookingNumber: booking.bookingNumber,
          startDate: booking.event.startDate,
          timezone: booking.event.timezone,
          items: booking.items.map((item) => ({
            name: item.ticketType.name,
            quantity: item.quantity,
          })),
          total: Number(booking.totalAmount),
          currency: booking.currency,
        }),
      });
    } catch (err) {
      this.logger.error(`Failed to queue confirmation for ${bookingId}`, err);
    }
  }
}
