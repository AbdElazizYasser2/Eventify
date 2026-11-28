import { Injectable } from '@nestjs/common';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import { Prisma } from '../../generated/prisma/client';
import { BookingStatus } from '../../generated/prisma/enums';
import { CreateBookingDto } from './dtos/create-booking.dto';
import { BookingsCreationService } from './services/bookings-creation.service';
import { BookingsLifecycleService } from './services/bookings-lifecycle.service';
import { BookingsQueryService } from './services/bookings-query.service';

@Injectable()
export class BookingsService {
  constructor(
    private readonly creation: BookingsCreationService,
    private readonly queries: BookingsQueryService,
    private readonly lifecycle: BookingsLifecycleService,
  ) {}

  create(userId: string, eventId: string, dto: CreateBookingDto) {
    return this.creation.create(userId, eventId, dto);
  }

  findMine(
    userId: string,
    pagination: PaginationParams,
    status?: BookingStatus,
  ) {
    return this.queries.findMine(userId, pagination, status);
  }

  findOneMine(userId: string, id: string) {
    return this.queries.findOneMine(userId, id);
  }

  findByEvent(
    user: AuthenticatedUser,
    eventId: string,
    pagination: PaginationParams,
    status?: BookingStatus,
  ) {
    return this.queries.findByEvent(user, eventId, pagination, status);
  }

  cancelMine(userId: string, id: string) {
    return this.lifecycle.cancelMine(userId, id);
  }

  confirmBooking(bookingId: string) {
    return this.lifecycle.confirm(bookingId);
  }

  confirmWithin(tx: Prisma.TransactionClient, bookingId: string) {
    return this.lifecycle.confirmWithin(tx, bookingId);
  }

  notifyConfirmed(bookingId: string) {
    return this.lifecycle.notifyConfirmed(bookingId);
  }
}
