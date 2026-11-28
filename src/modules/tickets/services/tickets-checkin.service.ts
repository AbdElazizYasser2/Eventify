import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { TicketMessages } from '../../../common/constants/messages.constant';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import {
  BookingStatus,
  EventStatus,
  TicketStatus,
} from '../../../generated/prisma/enums';
import { EventsService } from '../../events/events.service';
import { CHECKIN_OPENS_BEFORE_MS } from '../helpers/tickets.constants';
import { toManagedView } from '../helpers/tickets.utils';
import { TicketsRepository } from '../tickets.repository';

@Injectable()
export class TicketsCheckinService {
  private readonly logger = new Logger(TicketsCheckinService.name);

  constructor(
    private readonly ticketsRepository: TicketsRepository,
    private readonly eventsService: EventsService,
  ) {}

  async checkIn(user: AuthenticatedUser, rawCode: string) {
    const code = rawCode.toLowerCase();

    const ticket = await this.ticketsRepository.findByCode(code);

    if (!ticket) {
      throw new NotFoundException(TicketMessages.NOT_FOUND);
    }

    const event = await this.eventsService.getForManagement(
      user,
      ticket.eventId,
    );

    this.rejectIfNotValid(ticket);

    if (event.status !== EventStatus.PUBLISHED) {
      throw new ConflictException(TicketMessages.EVENT_NOT_ACTIVE);
    }

    const now = Date.now();

    if (now < event.startDate.getTime() - CHECKIN_OPENS_BEFORE_MS) {
      throw new BadRequestException(TicketMessages.CHECKIN_TOO_EARLY);
    }

    if (now >= event.endDate.getTime()) {
      throw new BadRequestException(TicketMessages.EVENT_ENDED);
    }

    if (ticket.bookingItem.booking.status !== BookingStatus.CONFIRMED) {
      throw new ConflictException(TicketMessages.BOOKING_NOT_CONFIRMED);
    }

    const marked = await this.ticketsRepository.markUsed(ticket.id, user.id);

    if (!marked) {
      const current = await this.ticketsRepository.findByCode(code);

      if (current) {
        this.rejectIfNotValid(current);
      }

      throw new ConflictException(TicketMessages.EVENT_NOT_ACTIVE);
    }

    this.logger.log(`Ticket ${ticket.id} checked in by ${user.id}`);

    const fresh = await this.ticketsRepository.findById(ticket.id);

    if (!fresh) {
      throw new NotFoundException(TicketMessages.NOT_FOUND);
    }

    return toManagedView(fresh);
  }

  private rejectIfNotValid(ticket: {
    status: TicketStatus;
    checkedInAt: Date | null;
  }) {
    switch (ticket.status) {
      case TicketStatus.USED:
        throw new ConflictException(
          ticket.checkedInAt
            ? `${TicketMessages.ALREADY_USED} at ${ticket.checkedInAt.toISOString()}`
            : TicketMessages.ALREADY_USED,
        );
      case TicketStatus.CANCELLED:
        throw new ConflictException(TicketMessages.TICKET_CANCELLED);
      case TicketStatus.EXPIRED:
        throw new ConflictException(TicketMessages.TICKET_EXPIRED);
      default:
        return;
    }
  }
}
