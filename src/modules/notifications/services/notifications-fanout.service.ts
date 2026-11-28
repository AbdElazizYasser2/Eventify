import { Injectable, Logger } from '@nestjs/common';
import { formatInTimeZone } from '../../../common/utils/format-date.util';
import type { Prisma } from '../../../generated/prisma/client';
import { EventStatus, NotificationType } from '../../../generated/prisma/enums';
import { eventCancelledTemplate } from '../../../infrastructure/mails/templates/event-cancelled.template';
import { eventReminderTemplate } from '../../../infrastructure/mails/templates/event-reminder.template';
import { SendEmailProducer } from '../../../infrastructure/queues/send-email.producer';
import { SendEmailJob } from '../../../infrastructure/queues/send-email.queue';
import {
  FANOUT_BATCH_SIZE,
  MESSAGE_MAX,
  TITLE_MAX,
} from '../helpers/notifications.constants';
import type {
  FanoutContent,
  FanoutEvent,
  FanoutKind,
} from '../helpers/notifications.types';
import { clip } from '../helpers/notifications.utils';
import {
  CANCELLED_AUDIENCE,
  NotificationsRepository,
  REMINDER_AUDIENCE,
} from '../notifications.repository';

@Injectable()
export class NotificationsFanoutService {
  private readonly logger = new Logger(NotificationsFanoutService.name);

  constructor(
    private readonly repository: NotificationsRepository,
    private readonly emailProducer: SendEmailProducer,
  ) {}

  async eventCancelled(eventId: string): Promise<number> {
    const event = await this.repository.findEvent(eventId);

    if (
      !event ||
      event.status !== EventStatus.CANCELLED ||
      !event.cancelledAt
    ) {
      return 0;
    }

    return this.fanOut(
      'EVENT_CANCELLED',
      event,
      CANCELLED_AUDIENCE(eventId, event.cancelledAt),
    );
  }

  async eventReminder(eventId: string): Promise<number> {
    const event = await this.repository.findEvent(eventId);

    if (
      !event ||
      event.status !== EventStatus.PUBLISHED ||
      event.startDate <= new Date()
    ) {
      return 0;
    }

    return this.fanOut('EVENT_REMINDER', event, REMINDER_AUDIENCE(eventId));
  }

  private async fanOut(
    kind: FanoutKind,
    event: FanoutEvent,
    audience: Prisma.BookingWhereInput,
  ): Promise<number> {
    const type = NotificationType[kind];
    const emailJob =
      kind === 'EVENT_CANCELLED'
        ? SendEmailJob.EVENT_CANCELLED
        : SendEmailJob.EVENT_REMINDER;

    let after: string | undefined;
    let total = 0;

    for (;;) {
      const ids = await this.repository.audienceUserIds(
        audience,
        FANOUT_BATCH_SIZE,
        after,
      );

      if (ids.length === 0) {
        break;
      }

      after = ids[ids.length - 1];

      const notified = new Set(
        await this.repository.notifiedUserIds(ids, type, event.id),
      );
      const targetIds = ids.filter((id) => !notified.has(id));

      if (targetIds.length > 0) {
        total += await this.notifyBatch(
          kind,
          type,
          emailJob,
          event,
          audience,
          targetIds,
        );
      }

      if (ids.length < FANOUT_BATCH_SIZE) {
        break;
      }
    }

    this.logger.log(`${kind} for event ${event.id}: ${total} users notified`);

    return total;
  }

  private async notifyBatch(
    kind: FanoutKind,
    type: NotificationType,
    emailJob: SendEmailJob,
    event: FanoutEvent,
    audience: Prisma.BookingWhereInput,
    userIds: string[],
  ): Promise<number> {
    const users = await this.repository.activeUsers(userIds);

    if (users.length === 0) {
      return 0;
    }

    const paid =
      kind === 'EVENT_CANCELLED'
        ? new Set(
            await this.repository.paidUserIds(
              audience,
              users.map((user) => user.id),
            ),
          )
        : new Set<string>();

    const items = users.map((user) => ({
      user,
      content: this.build(kind, event, user.firstName, paid.has(user.id)),
    }));

    await this.repository.createMany(
      items.map(({ user, content }) => ({
        userId: user.id,
        type,
        title: content.title,
        message: content.message,
        data: { eventId: event.id },
      })),
    );

    for (const { user, content } of items) {
      try {
        await this.emailProducer.send(emailJob, {
          to: user.email,
          subject: content.subject,
          html: content.html,
        });
      } catch (err) {
        this.logger.error(
          `Failed to queue ${emailJob} email for ${user.id}`,
          err,
        );
      }
    }

    return items.length;
  }

  private build(
    kind: FanoutKind,
    event: FanoutEvent,
    firstName: string,
    paid: boolean,
  ): FanoutContent {
    const eventTitle = clip(event.title, 150);

    if (kind === 'EVENT_CANCELLED') {
      const title = clip(`Event cancelled: ${eventTitle}`, TITLE_MAX);
      const reason = event.cancellationReason
        ? ` Reason: ${event.cancellationReason}`
        : '';
      const refund = paid
        ? ' Your payment will be refunded to your original payment method.'
        : '';

      return {
        title,
        message: clip(
          `"${eventTitle}" has been cancelled.${reason}${refund}`,
          MESSAGE_MAX,
        ),
        subject: title.replace(/[\r\n]+/g, ' '),
        html: eventCancelledTemplate({
          name: firstName,
          eventTitle: event.title,
          reason: event.cancellationReason,
          refund: paid,
        }),
      };
    }

    const title = clip(`Reminder: ${eventTitle}`, TITLE_MAX);

    return {
      title,
      message: clip(
        `"${eventTitle}" starts on ${formatInTimeZone(event.startDate, event.timezone)}.`,
        MESSAGE_MAX,
      ),
      subject: title.replace(/[\r\n]+/g, ' '),
      html: eventReminderTemplate({
        name: firstName,
        eventTitle: event.title,
        startDate: event.startDate,
        timezone: event.timezone,
      }),
    };
  }
}
