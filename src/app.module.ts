import './common/graphql/register-enums';

import { BullModule } from '@nestjs/bullmq';
import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';

import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

import { AuthModule } from './modules/auth/auth.module';

import { GqlExceptionFilter } from './common/filters/gql-exception.filter';
import { GraphqlModule } from './common/graphql/graphql.module';
import { GqlThrottlerGuard } from './common/guards/gql-throttler.guard';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TimeoutInterceptor } from './common/interceptors/timeout.interceptor';
import { RequestIdMiddleware } from './common/middlewares/request-id.middleware';
import { ThrottlingModule } from './common/throttler';

import { RedisModule } from './infrastructure/cache/redis.module';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { SendEmailModule } from './infrastructure/queues/send-email.module';
import { BookingsModule } from './modules/bookings/bookings.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { EventsModule } from './modules/events/events.module';
import { OrganizersModule } from './modules/organizers/organizers.module';
import { TicketTypesModule } from './modules/ticket-types/ticket-types.module';
import { VenuesModule } from './modules/venues/venues.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { TicketsModule } from './modules/tickets/tickets.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { FavoritesModule } from './modules/favorites/favorites.module';
import { EventLifecycleModule } from './modules/event-lifecycle/event-lifecycle.module';
import { UsersModule } from './modules/users/users.module';
import { AdminModule } from './modules/admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GraphqlModule,
    PrismaModule,
    RedisModule,
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get('REDIS_HOST', 'localhost'),
          port: Number(config.get('REDIS_PORT', 6379)),
        },
      }),
    }),
    SendEmailModule,
    ThrottlingModule,
    AuthModule,
    CategoriesModule,
    OrganizersModule,
    VenuesModule,
    EventsModule,
    TicketTypesModule,
    BookingsModule,
    PaymentsModule,
    TicketsModule,
    NotificationsModule,
    ReviewsModule,
    FavoritesModule,
    EventLifecycleModule,
    UsersModule,
    AdminModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: GqlThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
    { provide: APP_FILTER, useClass: GqlExceptionFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestIdMiddleware)
      .forRoutes({ path: 'graphql', method: RequestMethod.ALL });
  }
}
