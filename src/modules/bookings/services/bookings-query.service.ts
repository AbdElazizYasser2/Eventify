import { Injectable, NotFoundException } from '@nestjs/common';
import { BookingMessages } from '../../../common/constants/messages.constant';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import type { PaginationParams } from '../../../common/interfaces/pagination.interface';

import {
  buildPaginatedResult,
  getSkipTake,
} from '../../../common/utils/pagination.util';

import { EventsService } from '../../events/events.service';
import type { Prisma } from '../../../generated/prisma/client';
import { BookingStatus } from '../../../generated/prisma/enums';
import { BookingsRepository } from '../bookings.repository';
import { toBookingView } from '../helpers/bookings.utils';

@Injectable()
export class BookingsQueryService {
  constructor(
    private readonly bookingsRepository: BookingsRepository,
    private readonly eventsService: EventsService,
  ) {}

  findMine(
    userId: string,
    pagination: PaginationParams,
    status?: BookingStatus,
  ) {
    return this.paginate({ userId, ...(status ? { status } : {}) }, pagination);
  }

  async findOneMine(userId: string, id: string) {
    const booking = await this.bookingsRepository.findOwned(userId, id);

    if (!booking) {
      throw new NotFoundException(BookingMessages.NOT_FOUND);
    }

    return toBookingView(booking);
  }

  async findByEvent(
    user: AuthenticatedUser,
    eventId: string,
    pagination: PaginationParams,
    status?: BookingStatus,
  ) {
    await this.eventsService.getForManagement(user, eventId);

    return this.paginate(
      { eventId, ...(status ? { status } : {}) },
      pagination,
    );
  }

  private async paginate(
    where: Prisma.BookingWhereInput,
    pagination: PaginationParams,
  ) {
    const [items, total] = await Promise.all([
      this.bookingsRepository.findMany({
        where,
        ...getSkipTake(pagination),
      }),
      this.bookingsRepository.count(where),
    ]);

    return buildPaginatedResult(items.map(toBookingView), total, pagination);
  }
}
