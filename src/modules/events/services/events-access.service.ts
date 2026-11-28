import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventMessages } from '../../../common/constants/messages.constant';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import { hasPrismaCode } from '../../../common/utils/prisma-error.util';
import type { Prisma } from '../../../generated/prisma/client';
import {
  EventStatus,
  OrganizerStatus,
  UserRole,
} from '../../../generated/prisma/enums';
import { OrganizersService } from '../../organizers/organizers.service';
import { EventsRepository } from '../events.repository';

@Injectable()
export class EventsAccessService {
  constructor(
    private readonly eventsRepository: EventsRepository,
    private readonly organizersService: OrganizersService,
  ) {}

  async getOrThrow(id: string) {
    const event = await this.eventsRepository.findById(id);

    if (!event) {
      throw new NotFoundException(EventMessages.NOT_FOUND);
    }

    return event;
  }

  async getForWorkflowOrThrow(id: string) {
    const event = await this.eventsRepository.findForWorkflow(id);

    if (!event) {
      throw new NotFoundException(EventMessages.NOT_FOUND);
    }

    return event;
  }

  async getOrganizer(userId: string) {
    const organizer = await this.organizersService.findMine(userId);

    if (!organizer) {
      throw new ForbiddenException(EventMessages.ORGANIZER_NOT_APPROVED);
    }

    return organizer;
  }

  async requireApprovedOrganizer(userId: string) {
    const organizer = await this.getOrganizer(userId);

    if (organizer.status !== OrganizerStatus.APPROVED) {
      throw new ForbiddenException(EventMessages.ORGANIZER_NOT_APPROVED);
    }

    return organizer;
  }

  assertOwnership(eventOrganizerId: string, organizerId: string) {
    if (eventOrganizerId !== organizerId) {
      throw new ForbiddenException(EventMessages.NOT_OWNER);
    }
  }

  async assertCanManage(user: AuthenticatedUser, eventOrganizerId: string) {
    if (user.role === UserRole.ADMIN) {
      return;
    }

    const organizer = await this.getOrganizer(user.id);
    this.assertOwnership(eventOrganizerId, organizer.id);
  }

  async transition(
    id: string,
    from: EventStatus[],
    data: Prisma.EventUncheckedUpdateInput,
  ) {
    try {
      return await this.eventsRepository.guardedUpdate(id, from, data);
    } catch (error) {
      if (hasPrismaCode(error, 'P2025')) {
        throw new ConflictException(EventMessages.STATE_CHANGED);
      }
      throw error;
    }
  }
}
