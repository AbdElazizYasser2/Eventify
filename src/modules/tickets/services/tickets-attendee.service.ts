import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TicketMessages } from '../../../common/constants/messages.constant';
import type { Prisma } from '../../../generated/prisma/client';
import { TicketStatus } from '../../../generated/prisma/enums';
import { UpdateTicketAttendeeDto } from '../dtos/update-ticket-attendee.dto';
import { toOwnerView } from '../helpers/tickets.utils';
import { TicketsRepository } from '../tickets.repository';

@Injectable()
export class TicketsAttendeeService {
  constructor(private readonly ticketsRepository: TicketsRepository) {}

  async update(userId: string, id: string, dto: UpdateTicketAttendeeDto) {
    const data: Prisma.TicketUpdateManyMutationInput = {};

    if (dto.attendeeName !== undefined) {
      data.attendeeName = dto.attendeeName;
    }

    if (dto.attendeeEmail !== undefined) {
      data.attendeeEmail = dto.attendeeEmail?.toLowerCase() ?? null;
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(TicketMessages.NOTHING_TO_UPDATE);
    }

    const ticket = await this.ticketsRepository.findOwned(userId, id);

    if (!ticket) {
      throw new NotFoundException(TicketMessages.NOT_FOUND);
    }

    if (ticket.status !== TicketStatus.VALID) {
      throw new ConflictException(TicketMessages.NOT_VALID);
    }

    if (ticket.event.endDate <= new Date()) {
      throw new BadRequestException(TicketMessages.EVENT_ENDED);
    }

    const updated = await this.ticketsRepository.updateAttendee(
      userId,
      id,
      data,
    );

    if (!updated) {
      throw new ConflictException(TicketMessages.NOT_VALID);
    }

    const fresh = await this.ticketsRepository.findOwned(userId, id);

    if (!fresh) {
      throw new NotFoundException(TicketMessages.NOT_FOUND);
    }

    return toOwnerView(fresh);
  }
}
