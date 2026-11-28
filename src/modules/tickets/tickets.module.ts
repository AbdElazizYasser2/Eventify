import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { EventsModule } from '../events/events.module';
import { TicketsAttendeeService } from './services/tickets-attendee.service';
import { TicketsCheckinService } from './services/tickets-checkin.service';
import { TicketsQueryService } from './services/tickets-query.service';
import { TicketsRepository } from './tickets.repository';
import { TicketsResolver } from './tickets.resolver';
import { TicketsService } from './tickets.service';

@Module({
  imports: [AuthModule, PrismaModule, EventsModule],
  providers: [
    TicketsResolver,
    TicketsService,
    TicketsRepository,
    TicketsQueryService,
    TicketsAttendeeService,
    TicketsCheckinService,
  ],
  exports: [TicketsService],
})
export class TicketsModule {}
