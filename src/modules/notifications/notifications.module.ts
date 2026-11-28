import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { SendEmailModule } from '../../infrastructure/queues/send-email.module';
import { AuthModule } from '../auth/auth.module';
import { NOTIFICATIONS_QUEUE } from './helpers/notifications.constants';
import { NotificationsProcessor } from './notifications.processor';
import { NotificationsProducer } from './notifications.producer';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsResolver } from './notifications.resolver';
import { NotificationsService } from './notifications.service';
import { NotificationsFanoutService } from './services/notifications-fanout.service';
import { NotificationsMaintenanceService } from './services/notifications-maintenance.service';
import { NotificationsQueryService } from './services/notifications-query.service';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    SendEmailModule,
    BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE }),
  ],
  providers: [
    NotificationsResolver,
    NotificationsService,
    NotificationsRepository,
    NotificationsProducer,
    NotificationsProcessor,
    NotificationsQueryService,
    NotificationsFanoutService,
    NotificationsMaintenanceService,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
