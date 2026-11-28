import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { EventsModule } from '../events/events.module';
import { ReviewsRepository } from './reviews.repository';
import { ReviewsResolver } from './reviews.resolver';
import { ReviewsService } from './reviews.service';
import { ReviewsManagementService } from './services/reviews-management.service';
import { ReviewsQueryService } from './services/reviews-query.service';

@Module({
  imports: [AuthModule, PrismaModule, EventsModule],
  providers: [
    ReviewsResolver,
    ReviewsService,
    ReviewsRepository,
    ReviewsQueryService,
    ReviewsManagementService,
  ],
  exports: [ReviewsService],
})
export class ReviewsModule {}
