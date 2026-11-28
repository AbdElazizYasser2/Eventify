import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../../common/decorators/auth.decorator';
import { PaginationArgs } from '../../common/dtos/pagination-args.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { UserRole } from '../../generated/prisma/enums';
import { AdminService } from './admin.service';
import {
  AdminBookingsFilterDto,
  AdminPaymentsFilterDto,
} from './dtos/admin-filters.dto';
import { AdminPaymentDto } from './dtos/admin-payment.dto';
import { DashboardDto } from './dtos/dashboard.dto';
import {
  PaginatedAdminBookingsDto,
  PaginatedAdminPaymentsDto,
} from './dtos/paginated-admin.dto';
import { RevenuePointDto, RevenueQueryDto } from './dtos/revenue.dto';
import { DEFAULT_DASHBOARD_DAYS } from './helpers/admin.constants';

@Resolver()
export class AdminResolver {
  constructor(private readonly adminService: AdminService) {}

  @Query(() => DashboardDto)
  @Auth(UserRole.ADMIN)
  adminDashboard(
    @Args('days', { type: () => Int, defaultValue: DEFAULT_DASHBOARD_DAYS })
    days: number,
  ) {
    return this.adminService.getDashboard(days);
  }

  @Query(() => [RevenuePointDto])
  @Auth(UserRole.ADMIN)
  adminRevenue(@Args('input') input: RevenueQueryDto) {
    return this.adminService.getRevenue(input);
  }

  @Query(() => PaginatedAdminPaymentsDto)
  @Auth(UserRole.ADMIN)
  adminPayments(
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => AdminPaymentsFilterDto, nullable: true })
    filter?: AdminPaymentsFilterDto,
  ) {
    return this.adminService.payments(pagination, filter);
  }

  @Query(() => AdminPaymentDto)
  @Auth(UserRole.ADMIN)
  adminPayment(@Args('id', ParseIdPipe) id: string) {
    return this.adminService.payment(id);
  }

  @Query(() => PaginatedAdminBookingsDto)
  @Auth(UserRole.ADMIN)
  adminBookings(
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => AdminBookingsFilterDto, nullable: true })
    filter?: AdminBookingsFilterDto,
  ) {
    return this.adminService.bookings(pagination, filter);
  }
}
