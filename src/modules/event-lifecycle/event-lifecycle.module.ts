import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { EVENT_LIFECYCLE_QUEUE } from './event-lifecycle.constants';
import { EventLifecycleProcessor } from './event-lifecycle.processor';
import { EventLifecycleProducer } from './event-lifecycle.producer';
import { EventLifecycleRepository } from './event-lifecycle.repository';
import { EventLifecycleService } from './event-lifecycle.service';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({ name: EVENT_LIFECYCLE_QUEUE }),
  ],
  providers: [
    EventLifecycleRepository,
    EventLifecycleService,
    EventLifecycleProducer,
    EventLifecycleProcessor,
  ],
})
export class EventLifecycleModule {}
