import { BadRequestException, Injectable } from '@nestjs/common';
import { EventMessages } from '../../../common/constants/messages.constant';
import { OrganizerStatus } from '../../../generated/prisma/enums';
import { CategoriesService } from '../../categories/categories.service';
import { VenuesService } from '../../venues/venues.service';
import { UpdateEventDto } from '../dtos/update-event.dto';
import { EventsRepository } from '../events.repository';
import type {
  PlainEvent,
  Schedule,
  WorkflowEvent,
} from '../helpers/events.types';

@Injectable()
export class EventsValidatorService {
  constructor(
    private readonly categoriesService: CategoriesService,
    private readonly venuesService: VenuesService,
    private readonly eventsRepository: EventsRepository,
  ) {}

  assertSchedule(schedule: Schedule, requireFutureStart: boolean) {
    const { startDate, endDate, registrationOpensAt, registrationClosesAt } =
      schedule;

    if (endDate <= startDate) {
      throw new BadRequestException(EventMessages.INVALID_DATE_RANGE);
    }

    if (requireFutureStart && startDate <= new Date()) {
      throw new BadRequestException(EventMessages.START_IN_PAST);
    }

    if (
      registrationOpensAt &&
      registrationClosesAt &&
      registrationOpensAt >= registrationClosesAt
    ) {
      throw new BadRequestException(EventMessages.REGISTRATION_RANGE);
    }

    if (registrationClosesAt && registrationClosesAt > endDate) {
      throw new BadRequestException(EventMessages.REGISTRATION_AFTER_END);
    }

    if (registrationOpensAt && registrationOpensAt >= endDate) {
      throw new BadRequestException(EventMessages.REGISTRATION_AFTER_END);
    }
  }

  assertCapacity(maxAttendees: number | null, venueCapacity: number) {
    if (maxAttendees !== null && maxAttendees > venueCapacity) {
      throw new BadRequestException(EventMessages.CAPACITY_EXCEEDS_VENUE);
    }
  }

  assertPublishable(event: WorkflowEvent) {
    if (event.organizer.status !== OrganizerStatus.APPROVED) {
      throw new BadRequestException(EventMessages.ORGANIZER_NOT_APPROVED);
    }

    if (!event.venue.isActive) {
      throw new BadRequestException(EventMessages.VENUE_INACTIVE);
    }

    if (!event.category.isActive) {
      throw new BadRequestException(EventMessages.CATEGORY_INACTIVE);
    }

    if (event.startDate <= new Date()) {
      throw new BadRequestException(EventMessages.START_IN_PAST);
    }

    if (event._count.ticketTypes < 1) {
      throw new BadRequestException(EventMessages.NO_TICKET_TYPES);
    }
  }

  async validateDraftChanges(
    event: PlainEvent,
    data: UpdateEventDto,
    organizerId: string,
  ) {
    const touchesSchedule = [
      data.startDate,
      data.endDate,
      data.registrationOpensAt,
      data.registrationClosesAt,
    ].some((value) => value !== undefined);

    if (touchesSchedule) {
      this.assertSchedule(
        {
          startDate: data.startDate ?? event.startDate,
          endDate: data.endDate ?? event.endDate,
          registrationOpensAt:
            data.registrationOpensAt === undefined
              ? event.registrationOpensAt
              : (data.registrationOpensAt ?? null),
          registrationClosesAt:
            data.registrationClosesAt === undefined
              ? event.registrationClosesAt
              : (data.registrationClosesAt ?? null),
        },
        data.startDate !== undefined,
      );
    }

    if (data.categoryId && data.categoryId !== event.categoryId) {
      await this.categoriesService.findOne(data.categoryId);
    }

    if (data.venueId !== undefined || data.maxAttendees !== undefined) {
      const venue = await this.venuesService.findUsable(
        data.venueId ?? event.venueId,
        organizerId,
      );

      const maxAttendees =
        data.maxAttendees === undefined
          ? event.maxAttendees
          : (data.maxAttendees ?? null);

      this.assertCapacity(maxAttendees, venue.capacity);

      const issued = await this.eventsRepository.sumTicketQuantity(event.id);

      if (issued > (maxAttendees ?? venue.capacity)) {
        throw new BadRequestException(EventMessages.TICKETS_EXCEED_CAPACITY);
      }
    }
  }
}
