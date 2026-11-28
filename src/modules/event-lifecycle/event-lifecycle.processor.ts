import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import {
  EVENT_LIFECYCLE_QUEUE,
  EventLifecycleJob,
} from './event-lifecycle.constants';
import { EventLifecycleService } from './event-lifecycle.service';

@Processor(EVENT_LIFECYCLE_QUEUE)
export class EventLifecycleProcessor extends WorkerHost {
  constructor(private readonly lifecycle: EventLifecycleService) {
    super();
  }

  async process(job: Job): Promise<void> {
    switch (job.name) {
      case EventLifecycleJob.SWEEP:
        await this.lifecycle.sweep();
        return;
    }
  }
}
