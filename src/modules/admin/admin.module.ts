import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { AdminRepository } from './admin.repository';
import { AdminResolver } from './admin.resolver';
import { AdminService } from './admin.service';
import { AdminDashboardService } from './services/admin-dashboard.service';
import { AdminRecordsService } from './services/admin-records.service';
import { AdminRevenueService } from './services/admin-revenue.service';

@Module({
  imports: [AuthModule, PrismaModule],
  providers: [
    AdminResolver,
    AdminService,
    AdminRepository,
    AdminDashboardService,
    AdminRevenueService,
    AdminRecordsService,
  ],
})
export class AdminModule {}
