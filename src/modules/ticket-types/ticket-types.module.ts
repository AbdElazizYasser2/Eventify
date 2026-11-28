import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { EventsModule } from '../events/events.module';
import { TicketTypesRepository } from './ticket-types.repository';
import { TicketTypesResolver } from './ticket-types.resolver';
import { TicketTypesService } from './ticket-types.service';

@Module({
  imports: [AuthModule, PrismaModule, EventsModule],
  providers: [TicketTypesResolver, TicketTypesService, TicketTypesRepository],
  exports: [TicketTypesService],
})
export class TicketTypesModule {}
