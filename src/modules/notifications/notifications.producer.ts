import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import type { Queue } from 'bullmq';
import {
  CLEANUP_EVERY_MS,
  CLEANUP_ID,
  NOTIFICATIONS_QUEUE,
  NotificationJob,
  REMINDER_SWEEP_EVERY_MS,
  REMINDER_SWEEP_ID,
} from './helpers/notifications.constants';

const DAY_SECONDS = 24 * 60 * 60;

@Injectable()
export class NotificationsProducer implements OnModuleInit {
  private readonly logger = new Logger(NotificationsProducer.name);

  constructor(
    @InjectQueue(NOTIFICATIONS_QUEUE) private readonly queue: Queue,
  ) {}

  async onModuleInit() {
    try {
      await this.queue.upsertJobScheduler(
        REMINDER_SWEEP_ID,
        { every: REMINDER_SWEEP_EVERY_MS },
        {
          name: NotificationJob.REMINDER_SWEEP,
          opts: { removeOnComplete: true, removeOnFail: 50 },
        },
      );

      await this.queue.upsertJobScheduler(
        CLEANUP_ID,
        { every: CLEANUP_EVERY_MS },
        {
          name: NotificationJob.CLEANUP,
          opts: { removeOnComplete: true, removeOnFail: 50 },
        },
      );
    } catch (err) {
      this.logger.error('Failed to register notification schedulers', err);
    }
  }

  async scheduleEventCancelled(eventId: string): Promise<void> {
    await this.queue.add(
      NotificationJob.EVENT_CANCELLED,
      { eventId },
      {
        jobId: `event-cancelled-${eventId}`,
        attempts: 5,
        backoff: { type: 'exponential', delay: 10_000 },
        removeOnComplete: { age: 7 * DAY_SECONDS },
        removeOnFail: { age: DAY_SECONDS },
      },
    );
  }

  async scheduleEventReminder(eventId: string): Promise<void> {
    await this.queue.add(
      NotificationJob.EVENT_REMINDER,
      { eventId },
      {
        jobId: `event-reminder-${eventId}`,
        attempts: 5,
        backoff: { type: 'exponential', delay: 10_000 },
        removeOnComplete: { age: 2 * DAY_SECONDS },
        removeOnFail: { age: DAY_SECONDS },
      },
    );
  }
}
