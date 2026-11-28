import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { EventMessages } from '../../../common/constants/messages.constant';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import { hasPrismaCode } from '../../../common/utils/prisma-error.util';
import { EventStatus } from '../../../generated/prisma/enums';
import { eventApprovedTemplate } from '../../../infrastructure/mails/templates/event-approved.template';
import { eventRejectedTemplate } from '../../../infrastructure/mails/templates/event-rejected.template';
import { SendEmailProducer } from '../../../infrastructure/queues/send-email.producer';
import { SendEmailJob } from '../../../infrastructure/queues/send-email.queue';
import { NotificationsService } from '../../notifications/notifications.service';
import { EventsRepository } from '../events.repository';
import { EventsAccessService } from './events-access.service';
import { EventsValidatorService } from './events-validator.service';

@Injectable()
export class EventsWorkflowService {
  private readonly logger = new Logger(EventsWorkflowService.name);

  constructor(
    private readonly eventsRepository: EventsRepository,
    private readonly access: EventsAccessService,
    private readonly validator: EventsValidatorService,
    private readonly emailProducer: SendEmailProducer,
    private readonly notifications: NotificationsService,
  ) {}

  async submit(userId: string, id: string) {
    const organizer = await this.access.requireApprovedOrganizer(userId);
    const event = await this.access.getForWorkflowOrThrow(id);

    this.access.assertOwnership(event.organizerId, organizer.id);

    if (event.status !== EventStatus.DRAFT) {
      throw new ConflictException(EventMessages.INVALID_STATUS);
    }

    this.validator.assertPublishable(event);

    return this.access.transition(id, [EventStatus.DRAFT], {
      status: EventStatus.PENDING,
      rejectionReason: null,
    });
  }

  async withdraw(userId: string, id: string) {
    const organizer = await this.access.getOrganizer(userId);
    const event = await this.access.getOrThrow(id);

    this.access.assertOwnership(event.organizerId, organizer.id);

    if (event.status !== EventStatus.PENDING) {
      throw new ConflictException(EventMessages.INVALID_STATUS);
    }

    return this.access.transition(id, [EventStatus.PENDING], {
      status: EventStatus.DRAFT,
    });
  }

  async cancel(user: AuthenticatedUser, id: string, reason: string) {
    const event = await this.access.getOrThrow(id);

    await this.access.assertCanManage(user, event.organizerId);

    if (event.status !== EventStatus.PUBLISHED) {
      throw new ConflictException(EventMessages.INVALID_STATUS);
    }

    if (event.endDate <= new Date()) {
      throw new BadRequestException(EventMessages.EVENT_ENDED);
    }

    try {
      const result = await this.eventsRepository.cancelWithCascade(id, reason);

      this.logger.log(
        `Event ${id} cancelled: ${result.cancelledBookings} bookings, ${result.cancelledTickets} tickets`,
      );

      await this.notifications.notifyEventCancelled(id);
      return result.event;
    } catch (error) {
      if (hasPrismaCode(error, 'P2025')) {
        throw new ConflictException(EventMessages.STATE_CHANGED);
      }
      throw error;
    }
  }

  async approve(id: string) {
    const event = await this.access.getForWorkflowOrThrow(id);

    if (event.status !== EventStatus.PENDING) {
      throw new ConflictException(EventMessages.INVALID_STATUS);
    }

    this.validator.assertPublishable(event);

    const updated = await this.access.transition(id, [EventStatus.PENDING], {
      status: EventStatus.PUBLISHED,
      publishedAt: new Date(),
      rejectionReason: null,
    });

    await this.queueEmail(
      SendEmailJob.EVENT_APPROVED,
      event.organizer.user.email,
      'Your event was approved',
      eventApprovedTemplate(event.organizer.user.firstName, event.title),
    );

    return updated;
  }

  async reject(id: string, reason: string) {
    const event = await this.access.getForWorkflowOrThrow(id);

    if (event.status !== EventStatus.PENDING) {
      throw new ConflictException(EventMessages.INVALID_STATUS);
    }

    const updated = await this.access.transition(id, [EventStatus.PENDING], {
      status: EventStatus.DRAFT,
      rejectionReason: reason,
    });

    await this.queueEmail(
      SendEmailJob.EVENT_REJECTED,
      event.organizer.user.email,
      'Update on your event',
      eventRejectedTemplate(
        event.organizer.user.firstName,
        event.title,
        reason,
      ),
    );

    return updated;
  }

  private async queueEmail(
    job: SendEmailJob,
    to: string,
    subject: string,
    html: string,
  ): Promise<void> {
    try {
      await this.emailProducer.send(job, { to, subject, html });
    } catch (err) {
      this.logger.error(`Failed to queue ${job} email`, err);
    }
  }
}
