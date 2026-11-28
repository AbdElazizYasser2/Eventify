import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CategoriesModule } from '../categories/categories.module';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { OrganizersModule } from '../organizers/organizers.module';
import { VenuesRepository } from './venues.repository';
import { VenuesResolver } from './venues.resolver';
import { VenuesService } from './venues.service';

@Module({
  imports: [AuthModule, PrismaModule, OrganizersModule, CategoriesModule],
  providers: [VenuesResolver, VenuesService, VenuesRepository],
  exports: [VenuesService],
})
export class VenuesModule {}
