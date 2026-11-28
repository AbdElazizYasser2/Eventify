import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import type { Queue } from 'bullmq';
import {
  EVENT_LIFECYCLE_QUEUE,
  EventLifecycleJob,
  LIFECYCLE_SWEEP_EVERY_MS,
  LIFECYCLE_SWEEP_ID,
} from './event-lifecycle.constants';

@Injectable()
export class EventLifecycleProducer implements OnModuleInit {
  private readonly logger = new Logger(EventLifecycleProducer.name);

  constructor(
    @InjectQueue(EVENT_LIFECYCLE_QUEUE) private readonly queue: Queue,
  ) {}

  async onModuleInit() {
    try {
      await this.queue.upsertJobScheduler(
        LIFECYCLE_SWEEP_ID,
        { every: LIFECYCLE_SWEEP_EVERY_MS },
        {
          name: EventLifecycleJob.SWEEP,
          opts: { removeOnComplete: true, removeOnFail: 50 },
        },
      );
    } catch (err) {
      this.logger.error('Failed to register the event lifecycle sweeper', err);
    }
  }
}
