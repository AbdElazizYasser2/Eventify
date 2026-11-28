import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TicketTypeMessages } from '../../common/constants/messages.constant';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { hasPrismaCode } from '../../common/utils/prisma-error.util';
import { EventStatus } from '../../generated/prisma/enums';
import { EventsService } from '../events/events.service';
import { CreateTicketTypeDto } from './dtos/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dtos/update-ticket-type.dto';
import type { TxResult } from './helpers/ticket-types.types';
import { stripNullRequired, toView } from './helpers/ticket-types.utils';
import { TicketTypesRepository } from './ticket-types.repository';

@Injectable()
export class TicketTypesService {
  constructor(
    private readonly ticketTypesRepository: TicketTypesRepository,
    private readonly eventsService: EventsService,
  ) {}

  async findByEvent(eventId: string) {
    const event = await this.eventsService.findOne(eventId);
    const now = new Date();

    if (event.status !== EventStatus.PUBLISHED || event.endDate <= now) {
      return [];
    }

    const ticketTypes =
      await this.ticketTypesRepository.findActiveByEvent(eventId);

    return ticketTypes.map((ticketType) => toView(ticketType, now));
  }

  async findManaged(user: AuthenticatedUser, eventId: string) {
    await this.eventsService.getForManagement(user, eventId);

    const ticketTypes =
      await this.ticketTypesRepository.findAllByEvent(eventId);

    return ticketTypes.map((ticketType) => toView(ticketType));
  }

  async create(userId: string, eventId: string, dto: CreateTicketTypeDto) {
    await this.eventsService.getForOrganizerEdit(userId, eventId);

    this.assertSaleWindow(dto.saleStartsAt ?? null, dto.saleEndsAt ?? null);
    this.assertSaleEndInFuture(dto.saleEndsAt);

    const result = await this.ticketTypesRepository.create({
      ...dto,
      eventId,
    });

    return toView(this.unwrap(result));
  }

  async update(userId: string, id: string, dto: UpdateTicketTypeDto) {
    const current = await this.getOrThrow(id);

    await this.eventsService.getForOrganizerEdit(userId, current.eventId);

    const data = stripNullRequired(dto);

    const saleStartsAt =
      data.saleStartsAt === undefined
        ? current.saleStartsAt
        : (data.saleStartsAt ?? null);
    const saleEndsAt =
      data.saleEndsAt === undefined
        ? current.saleEndsAt
        : (data.saleEndsAt ?? null);

    this.assertSaleWindow(saleStartsAt, saleEndsAt);
    this.assertSaleEndInFuture(data.saleEndsAt);

    const result = await this.ticketTypesRepository.update(
      current.eventId,
      id,
      data,
    );

    return toView(this.unwrap(result));
  }

  async remove(userId: string, id: string): Promise<string> {
    const current = await this.getOrThrow(id);

    await this.eventsService.getForOrganizerEdit(userId, current.eventId);

    try {
      this.unwrap(await this.ticketTypesRepository.remove(current.eventId, id));
    } catch (error) {
      if (hasPrismaCode(error, 'P2003')) {
        throw new ConflictException(TicketTypeMessages.IN_USE);
      }
      throw error;
    }

    return TicketTypeMessages.DELETED;
  }

  private async getOrThrow(id: string) {
    const ticketType = await this.ticketTypesRepository.findById(id);

    if (!ticketType) {
      throw new NotFoundException(TicketTypeMessages.NOT_FOUND);
    }

    return ticketType;
  }

  private assertSaleWindow(start: Date | null, end: Date | null) {
    if (start && end && start >= end) {
      throw new BadRequestException(TicketTypeMessages.INVALID_SALE_WINDOW);
    }
  }

  private assertSaleEndInFuture(end?: Date | null) {
    if (end && end <= new Date()) {
      throw new BadRequestException(TicketTypeMessages.SALE_END_IN_PAST);
    }
  }

  private unwrap<T>(result: TxResult<T>): T {
    if (result.ok) {
      return result.value;
    }

    switch (result.reason) {
      case 'EVENT_STATE':
        throw new ConflictException(TicketTypeMessages.LOCKED);
      case 'TOO_MANY':
        throw new BadRequestException(TicketTypeMessages.TOO_MANY);
      case 'CAPACITY':
        throw new BadRequestException(TicketTypeMessages.EXCEEDS_CAPACITY);
      case 'NOT_FOUND':
        throw new NotFoundException(TicketTypeMessages.NOT_FOUND);
      case 'BELOW_SOLD':
        throw new BadRequestException(TicketTypeMessages.BELOW_SOLD);
      case 'LAST_ACTIVE':
        throw new ConflictException(TicketTypeMessages.LAST_ACTIVE);
      case 'HAS_SALES':
        throw new ConflictException(TicketTypeMessages.HAS_SALES);
    }
  }
}
