import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AdminMessages } from '../../../common/constants/messages.constant';
import type { PaginationParams } from '../../../common/interfaces/pagination.interface';
import {
  buildPaginatedResult,
  getSkipTake,
} from '../../../common/utils/pagination.util';
import type { Prisma } from '../../../generated/prisma/client';
import { AdminRepository } from '../admin.repository';
import {
  AdminBookingsFilterDto,
  AdminPaymentsFilterDto,
} from '../dtos/admin-filters.dto';
import { toAdminBookingView, toAdminPaymentView } from '../helpers/admin.utils';

function createdRange(
  from?: Date,
  to?: Date,
): Prisma.DateTimeFilter | undefined {
  if (from && to && from > to) {
    throw new BadRequestException(AdminMessages.INVALID_RANGE);
  }

  if (!from && !to) {
    return undefined;
  }

  return { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) };
}

@Injectable()
export class AdminRecordsService {
  constructor(private readonly repository: AdminRepository) {}

  async payments(
    pagination: PaginationParams,
    filter?: AdminPaymentsFilterDto,
  ) {
    const range = createdRange(filter?.createdFrom, filter?.createdTo);

    const where: Prisma.PaymentWhereInput = {
      ...(filter?.status ? { status: filter.status } : {}),
      ...(filter?.bookingId ? { bookingId: filter.bookingId } : {}),
      ...(filter?.transactionId
        ? { transactionId: filter.transactionId.trim() }
        : {}),
      ...(range ? { createdAt: range } : {}),
    };

    const [items, total] = await Promise.all([
      this.repository.findPayments({ where, ...getSkipTake(pagination) }),
      this.repository.countPayments(where),
    ]);

    return buildPaginatedResult(
      items.map(toAdminPaymentView),
      total,
      pagination,
    );
  }

  async payment(id: string) {
    const payment = await this.repository.findPayment(id);

    if (!payment) {
      throw new NotFoundException(AdminMessages.PAYMENT_NOT_FOUND);
    }

    return toAdminPaymentView(payment);
  }

  async bookings(
    pagination: PaginationParams,
    filter?: AdminBookingsFilterDto,
  ) {
    const range = createdRange(filter?.createdFrom, filter?.createdTo);

    const where: Prisma.BookingWhereInput = {
      ...(filter?.status ? { status: filter.status } : {}),
      ...(filter?.paymentStatus ? { paymentStatus: filter.paymentStatus } : {}),
      ...(filter?.eventId ? { eventId: filter.eventId } : {}),
      ...(filter?.userId ? { userId: filter.userId } : {}),
      ...(filter?.bookingNumber
        ? { bookingNumber: filter.bookingNumber.trim().toUpperCase() }
        : {}),
      ...(range ? { createdAt: range } : {}),
    };

    const [items, total] = await Promise.all([
      this.repository.findBookings({ where, ...getSkipTake(pagination) }),
      this.repository.countBookings(where),
    ]);

    return buildPaginatedResult(
      items.map(toAdminBookingView),
      total,
      pagination,
    );
  }
}
