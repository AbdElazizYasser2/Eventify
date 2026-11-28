import { Injectable } from '@nestjs/common';
import type { PaginationParams } from '../../common/interfaces/pagination.interface';
import {
  AdminBookingsFilterDto,
  AdminPaymentsFilterDto,
} from './dtos/admin-filters.dto';
import { RevenueQueryDto } from './dtos/revenue.dto';
import { AdminDashboardService } from './services/admin-dashboard.service';
import { AdminRecordsService } from './services/admin-records.service';
import { AdminRevenueService } from './services/admin-revenue.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly dashboard: AdminDashboardService,
    private readonly revenue: AdminRevenueService,
    private readonly records: AdminRecordsService,
  ) {}

  getDashboard(days: number) {
    return this.dashboard.get(days);
  }

  getRevenue(query: RevenueQueryDto) {
    return this.revenue.series(query);
  }

  payments(pagination: PaginationParams, filter?: AdminPaymentsFilterDto) {
    return this.records.payments(pagination, filter);
  }

  payment(id: string) {
    return this.records.payment(id);
  }

  bookings(pagination: PaginationParams, filter?: AdminBookingsFilterDto) {
    return this.records.bookings(pagination, filter);
  }
}
