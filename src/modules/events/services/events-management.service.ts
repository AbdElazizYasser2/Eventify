import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { EventMessages } from '../../../common/constants/messages.constant';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import { hasPrismaCode } from '../../../common/utils/prisma-error.util';
import { uniqueSlug } from '../../../common/utils/slug.util';
import { EventStatus } from '../../../generated/prisma/enums';
import { CategoriesService } from '../../categories/categories.service';
import { VenuesService } from '../../venues/venues.service';
import { CreateEventDto } from '../dtos/create-event.dto';
import { UpdateEventDto } from '../dtos/update-event.dto';
import { EventsRepository } from '../events.repository';
import {
  PUBLISHED_EDITABLE_FIELDS,
  SLUG_ATTEMPTS,
} from '../helpers/events.constants';
import { stripNullRequired } from '../helpers/events.utils';
import { EventsAccessService } from './events-access.service';
import { EventsValidatorService } from './events-validator.service';

@Injectable()
export class EventsManagementService {
  constructor(
    private readonly eventsRepository: EventsRepository,
    private readonly access: EventsAccessService,
    private readonly validator: EventsValidatorService,
    private readonly categoriesService: CategoriesService,
    private readonly venuesService: VenuesService,
  ) {}

  async create(userId: string, dto: CreateEventDto) {
    const organizer = await this.access.requireApprovedOrganizer(userId);

    this.validator.assertSchedule(
      {
        startDate: dto.startDate,
        endDate: dto.endDate,
        registrationOpensAt: dto.registrationOpensAt ?? null,
        registrationClosesAt: dto.registrationClosesAt ?? null,
      },
      true,
    );

    await this.categoriesService.findOne(dto.categoryId);
    const venue = await this.venuesService.findUsable(
      dto.venueId,
      organizer.id,
    );

    this.validator.assertCapacity(dto.maxAttendees ?? null, venue.capacity);

    for (let attempt = 0; attempt < SLUG_ATTEMPTS; attempt++) {
      try {
        return await this.eventsRepository.create({
          ...dto,
          organizerId: organizer.id,
          slug: uniqueSlug(dto.title),
          timezone: dto.timezone ?? venue.timezone,
        });
      } catch (error) {
        if (!hasPrismaCode(error, 'P2002')) {
          throw error;
        }
      }
    }

    throw new ConflictException(EventMessages.SLUG_CONFLICT);
  }

  async update(userId: string, id: string, dto: UpdateEventDto) {
    const organizer = await this.access.requireApprovedOrganizer(userId);
    const event = await this.access.getOrThrow(id);

    this.access.assertOwnership(event.organizerId, organizer.id);

    if (
      event.status !== EventStatus.DRAFT &&
      event.status !== EventStatus.PUBLISHED
    ) {
      throw new ConflictException(EventMessages.NOT_EDITABLE);
    }

    const data = stripNullRequired(dto);

    if (event.status === EventStatus.PUBLISHED) {
      const hasLockedField = Object.entries(data).some(
        ([key, value]) =>
          value !== undefined && !PUBLISHED_EDITABLE_FIELDS.has(key),
      );

      if (hasLockedField) {
        throw new BadRequestException(EventMessages.FIELDS_LOCKED);
      }
    } else {
      await this.validator.validateDraftChanges(event, data, organizer.id);
    }

    return this.access.transition(id, [event.status], data);
  }

  async remove(user: AuthenticatedUser, id: string): Promise<string> {
    const event = await this.access.getOrThrow(id);

    await this.access.assertCanManage(user, event.organizerId);

    if (
      event.status !== EventStatus.DRAFT &&
      event.status !== EventStatus.CANCELLED
    ) {
      throw new ConflictException(EventMessages.INVALID_STATUS);
    }

    await this.access.transition(id, [event.status], {
      deletedAt: new Date(),
    });

    return EventMessages.DELETED;
  }
}
