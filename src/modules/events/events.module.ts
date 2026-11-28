import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { SendEmailModule } from '../../infrastructure/queues/send-email.module';
import { AuthModule } from '../auth/auth.module';
import { CategoriesModule } from '../categories/categories.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { OrganizersModule } from '../organizers/organizers.module';
import { VenuesModule } from '../venues/venues.module';
import { EventsRepository } from './events.repository';
import { EventsResolver } from './events.resolver';
import { EventsService } from './events.service';
import { EventsAccessService } from './services/events-access.service';
import { EventsManagementService } from './services/events-management.service';
import { EventsQueryService } from './services/events-query.service';
import { EventsValidatorService } from './services/events-validator.service';
import { EventsWorkflowService } from './services/events-workflow.service';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    SendEmailModule,
    OrganizersModule,
    CategoriesModule,
    VenuesModule,
    NotificationsModule,
  ],
  providers: [
    EventsResolver,
    EventsService,
    EventsRepository,
    EventsAccessService,
    EventsValidatorService,
    EventsQueryService,
    EventsManagementService,
    EventsWorkflowService,
  ],
  exports: [EventsService],
})
export class EventsModule {}
