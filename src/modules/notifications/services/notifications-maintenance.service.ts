import { Injectable, Logger } from '@nestjs/common';
import {
  HOUR_MS,
  MAX_EVENTS_PER_SWEEP,
  MAX_RETENTION_DAYS,
  READ_RETENTION_DAYS,
  REMINDER_WINDOW_MS,
} from '../helpers/notifications.constants';
import { NotificationsProducer } from '../notifications.producer';
import { NotificationsRepository } from '../notifications.repository';

const DAY_MS = 24 * HOUR_MS;

@Injectable()
export class NotificationsMaintenanceService {
  private readonly logger = new Logger(NotificationsMaintenanceService.name);

  constructor(
    private readonly repository: NotificationsRepository,
    private readonly producer: NotificationsProducer,
  ) {}

  async sweepReminders(): Promise<number> {
    const now = new Date();
    const events = await this.repository.findUpcomingEventIds(
      now,
      new Date(now.getTime() + REMINDER_WINDOW_MS),
      MAX_EVENTS_PER_SWEEP,
    );

    for (const { id } of events) {
      try {
        await this.producer.scheduleEventReminder(id);
      } catch (err) {
        this.logger.error(`Failed to schedule reminder for event ${id}`, err);
      }
    }

    return events.length;
  }

  async cleanup(): Promise<number> {
    const now = Date.now();

    const deleted = await this.repository.deleteOld(
      new Date(now - READ_RETENTION_DAYS * DAY_MS),
      new Date(now - MAX_RETENTION_DAYS * DAY_MS),
    );

    if (deleted > 0) {
      this.logger.log(`Cleaned up ${deleted} old notifications`);
    }

    return deleted;
  }
}
