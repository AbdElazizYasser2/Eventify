import { BadRequestException, Injectable } from '@nestjs/common';
import { AdminMessages } from '../../../common/constants/messages.constant';
import {
  BookingStatus,
  EventStatus,
  OrganizerStatus,
  TicketStatus,
  UserStatus,
} from '../../../generated/prisma/enums';
import { AdminRepository } from '../admin.repository';
import {
  DAY_MS,
  MAX_DASHBOARD_DAYS,
  OVERDUE_GRACE_MS,
} from '../helpers/admin.constants';
import type { CurrencyTotal } from '../helpers/admin.types';
import { round2, toStatusCounts } from '../helpers/admin.utils';

function summarize(paid: CurrencyTotal[], refunded: CurrencyTotal[]) {
  const currencies = new Set([
    ...paid.map((row) => row.currency),
    ...refunded.map((row) => row.currency),
  ]);

  return [...currencies].sort().map((currency) => {
    const gross = paid.find((row) => row.currency === currency);
    const back = refunded.find((row) => row.currency === currency);
    const grossTotal = gross?.total ?? 0;
    const refundedTotal = back?.total ?? 0;

    return {
      currency,
      gross: round2(grossTotal),
      refunded: round2(refundedTotal),
      net: round2(grossTotal - refundedTotal),
      paymentsCount: gross?.count ?? 0,
    };
  });
}

@Injectable()
export class AdminDashboardService {
  constructor(private readonly repository: AdminRepository) {}

  async get(days: number) {
    if (!Number.isInteger(days) || days < 1 || days > MAX_DASHBOARD_DAYS) {
      throw new BadRequestException(AdminMessages.INVALID_DAYS);
    }

    const periodEnd = new Date();
    const periodStart = new Date(periodEnd.getTime() - days * DAY_MS);

    const [
      users,
      newUsers,
      organizers,
      events,
      bookings,
      bookingsInPeriod,
      tickets,
      paid,
      refunded,
      paymentsNeedingRefund,
      overdueBookings,
    ] = await Promise.all([
      this.repository.usersByStatus(),
      this.repository.countNewUsers(periodStart),
      this.repository.organizersByStatus(),
      this.repository.eventsByStatus(),
      this.repository.bookingsByStatus(),
      this.repository.countBookingsSince(periodStart),
      this.repository.ticketsByStatus(),
      this.repository.paidByCurrency(periodStart, periodEnd),
      this.repository.refundedByCurrency(periodStart, periodEnd),
      this.repository.countPaymentsNeedingRefund(),
      this.repository.countOverdueBookings(
        new Date(periodEnd.getTime() - OVERDUE_GRACE_MS),
      ),
    ]);

    const countOf = (
      rows: { status: string; count: number }[],
      status: string,
    ) => rows.find((row) => row.status === status)?.count ?? 0;

    return {
      periodDays: days,
      periodStart,
      periodEnd,
      users: {
        total: users.reduce((sum, row) => sum + row.count, 0),
        active: countOf(users, UserStatus.ACTIVE),
        suspended: countOf(users, UserStatus.SUSPENDED),
        newInPeriod: newUsers,
      },
      organizers: toStatusCounts(Object.values(OrganizerStatus), organizers),
      events: toStatusCounts(Object.values(EventStatus), events),
      bookings: toStatusCounts(Object.values(BookingStatus), bookings),
      bookingsCreatedInPeriod: bookingsInPeriod,
      tickets: toStatusCounts(Object.values(TicketStatus), tickets),
      revenue: summarize(paid, refunded),
      attention: {
        pendingOrganizers: countOf(organizers, OrganizerStatus.PENDING),
        pendingEvents: countOf(events, EventStatus.PENDING),
        paymentsNeedingRefund,
        overdueBookings,
      },
    };
  }
}
