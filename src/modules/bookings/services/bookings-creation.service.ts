import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { BookingMessages } from '../../../common/constants/messages.constant';
import { BookingStatus, UserStatus } from '../../../generated/prisma/enums';
import { BookingExpiryProducer } from '../bookings-expiry.producer';
import { BookingsRepository } from '../bookings.repository';
import type { BookingItemInputDto } from '../dtos/create-booking.dto';
import { CreateBookingDto } from '../dtos/create-booking.dto';
import {
  MAX_QTY_PER_TYPE,
  MAX_TICKETS_PER_BOOKING,
} from '../helpers/bookings.constants';
import type { BookingLine } from '../helpers/bookings.types';
import { toBookingView, unwrapBooking } from '../helpers/bookings.utils';
import { BookingsMailService } from './bookings-mail.service';

@Injectable()
export class BookingsCreationService {
  private readonly logger = new Logger(BookingsCreationService.name);

  constructor(
    private readonly bookingsRepository: BookingsRepository,
    private readonly expiryProducer: BookingExpiryProducer,
    private readonly mail: BookingsMailService,
  ) {}

  async create(userId: string, eventId: string, dto: CreateBookingDto) {
    const lines = this.mergeLines(dto.items);
    const account = await this.bookingsRepository.findActiveUser(userId);

    if (!account || account.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException(BookingMessages.ACCOUNT_INACTIVE);
    }

    const booking = unwrapBooking(
      await this.bookingsRepository.create(account.id, eventId, lines),
    );

    if (booking.status === BookingStatus.PENDING && booking.expiresAt) {
      await this.scheduleExpiry(booking.id, booking.expiresAt);
    }

    if (booking.status === BookingStatus.CONFIRMED) {
      await this.mail.queueConfirmation(booking.id);
    }

    return toBookingView(booking);
  }

  private mergeLines(items: BookingItemInputDto[]): BookingLine[] {
    const merged = new Map<string, number>();

    for (const item of items) {
      const id = item.ticketTypeId.toLowerCase();
      merged.set(id, (merged.get(id) ?? 0) + item.quantity);
    }

    let total = 0;

    for (const quantity of merged.values()) {
      if (quantity > MAX_QTY_PER_TYPE) {
        throw new BadRequestException(BookingMessages.MAX_PER_TYPE);
      }
      total += quantity;
    }

    if (total > MAX_TICKETS_PER_BOOKING) {
      throw new BadRequestException(BookingMessages.MAX_PER_BOOKING);
    }

    return [...merged].map(([ticketTypeId, quantity]) => ({
      ticketTypeId,
      quantity,
    }));
  }

  private async scheduleExpiry(bookingId: string, expiresAt: Date) {
    try {
      await this.expiryProducer.schedule(bookingId, expiresAt);
    } catch (err) {
      this.logger.error(`Failed to schedule expiry for ${bookingId}`, err);
    }
  }
}
