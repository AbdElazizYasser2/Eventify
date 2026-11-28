import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import {
  NOTIFICATIONS_QUEUE,
  NotificationJob,
} from './helpers/notifications.constants';
import { NotificationsFanoutService } from './services/notifications-fanout.service';
import { NotificationsMaintenanceService } from './services/notifications-maintenance.service';

@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  constructor(
    private readonly fanout: NotificationsFanoutService,
    private readonly maintenance: NotificationsMaintenanceService,
  ) {
    super();
  }

  async process(job: Job<{ eventId?: string }>): Promise<void> {
    switch (job.name) {
      case NotificationJob.EVENT_CANCELLED:
        if (job.data.eventId) {
          await this.fanout.eventCancelled(job.data.eventId);
        }
        return;
      case NotificationJob.EVENT_REMINDER:
        if (job.data.eventId) {
          await this.fanout.eventReminder(job.data.eventId);
        }
        return;
      case NotificationJob.REMINDER_SWEEP:
        await this.maintenance.sweepReminders();
        return;
      case NotificationJob.CLEANUP:
        await this.maintenance.cleanup();
        return;
    }
  }
}
