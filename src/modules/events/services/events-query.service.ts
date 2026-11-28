import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventMessages } from '../../../common/constants/messages.constant';
import type { PaginationParams } from '../../../common/interfaces/pagination.interface';
import {
  buildPaginatedResult,
  getSkipTake,
} from '../../../common/utils/pagination.util';
import type { Prisma } from '../../../generated/prisma/client';
import {
  EventStatus,
  EventVisibility,
  OrganizerStatus,
} from '../../../generated/prisma/enums';
import { EventsFilterDto } from '../dtos/events-filter.dto';
import { EventsRepository } from '../events.repository';
import { RECENT_ORDER, UPCOMING_ORDER } from '../helpers/events.constants';
import { EventsAccessService } from './events-access.service';

@Injectable()
export class EventsQueryService {
  constructor(
    private readonly eventsRepository: EventsRepository,
    private readonly access: EventsAccessService,
  ) {}

  async findAll(pagination: PaginationParams, filter?: EventsFilterDto) {
    if (
      filter?.startFrom &&
      filter.startTo &&
      filter.startFrom > filter.startTo
    ) {
      throw new BadRequestException(EventMessages.INVALID_FILTER_RANGE);
    }

    const startDate: Prisma.DateTimeFilter = {};
    if (filter?.startFrom) startDate.gte = filter.startFrom;
    if (filter?.startTo) startDate.lte = filter.startTo;

    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      status: EventStatus.PUBLISHED,
      visibility: EventVisibility.PUBLIC,
      endDate: { gte: new Date() },
      organizer: { is: { status: OrganizerStatus.APPROVED } },
      ...(Object.keys(startDate).length ? { startDate } : {}),
      ...(filter?.categoryId ? { categoryId: filter.categoryId } : {}),
      ...(filter?.venueId ? { venueId: filter.venueId } : {}),
      ...(filter?.city
        ? {
            venue: {
              is: {
                city: { equals: filter.city, mode: 'insensitive' as const },
              },
            },
          }
        : {}),
      ...(filter?.search
        ? { title: { contains: filter.search, mode: 'insensitive' as const } }
        : {}),
    };

    return this.paginate(where, pagination, UPCOMING_ORDER);
  }

  async findOne(id: string) {
    const event = await this.eventsRepository.findPublicById(id);

    if (!event) {
      throw new NotFoundException(EventMessages.NOT_FOUND);
    }

    return event;
  }

  async findMyEvents(
    userId: string,
    pagination: PaginationParams,
    status?: EventStatus,
  ) {
    const organizer = await this.access.getOrganizer(userId);

    return this.paginate(
      {
        organizerId: organizer.id,
        deletedAt: null,
        ...(status ? { status } : {}),
      },
      pagination,
      RECENT_ORDER,
    );
  }

  async findMyEvent(userId: string, id: string) {
    const organizer = await this.access.getOrganizer(userId);
    const event = await this.access.getOrThrow(id);

    this.access.assertOwnership(event.organizerId, organizer.id);

    return event;
  }

  async findAllForAdmin(pagination: PaginationParams, status?: EventStatus) {
    return this.paginate(
      { deletedAt: null, ...(status ? { status } : {}) },
      pagination,
      RECENT_ORDER,
    );
  }

  private async paginate(
    where: Prisma.EventWhereInput,
    pagination: PaginationParams,
    orderBy: Prisma.EventOrderByWithRelationInput[],
  ) {
    const [items, total] = await Promise.all([
      this.eventsRepository.findMany({
        where,
        orderBy,
        ...getSkipTake(pagination),
      }),
      this.eventsRepository.count(where),
    ]);

    return buildPaginatedResult(items, total, pagination);
  }
}
