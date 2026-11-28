import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { SendEmailModule } from '../../infrastructure/queues/send-email.module';
import { AuthModule } from '../auth/auth.module';
import { EventsModule } from '../events/events.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BookingExpiryProducer } from './bookings-expiry.producer';
import { BookingExpiryProcessor } from './bookings.processor';
import { BookingsRepository } from './bookings.repository';
import { BookingsResolver } from './bookings.resolver';
import { BookingsService } from './bookings.service';
import { BOOKING_EXPIRY_QUEUE } from './helpers/bookings.constants';
import { BookingsCreationService } from './services/bookings-creation.service';
import { BookingsLifecycleService } from './services/bookings-lifecycle.service';
import { BookingsMailService } from './services/bookings-mail.service';
import { BookingsQueryService } from './services/bookings-query.service';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    EventsModule,
    SendEmailModule,
    NotificationsModule,
    BullModule.registerQueue({ name: BOOKING_EXPIRY_QUEUE }),
  ],
  providers: [
    BookingsResolver,
    BookingsService,
    BookingsRepository,
    BookingsCreationService,
    BookingsQueryService,
    BookingsLifecycleService,
    BookingsMailService,
    BookingExpiryProducer,
    BookingExpiryProcessor,
  ],
  exports: [BookingsService],
})
export class BookingsModule {}
