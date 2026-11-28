import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BookingMessages } from '../../../common/constants/messages.constant';
import type { BookingResult, BookingWithItems } from './bookings.types';

export function toBookingView(booking: BookingWithItems) {
  return {
    ...booking,
    totalAmount: Number(booking.totalAmount),
    items: booking.items.map((item) => ({
      id: item.id,
      ticketTypeId: item.ticketTypeId,
      ticketTypeName: item.ticketType.name,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      subtotal: Number(item.subtotal),
    })),
  };
}

export function unwrapBooking<T>(result: BookingResult<T>): T {
  if (result.ok) {
    return result.value;
  }

  switch (result.reason) {
    case 'EVENT_UNAVAILABLE':
      throw new NotFoundException(BookingMessages.EVENT_UNAVAILABLE);
    case 'EVENT_ENDED':
      throw new BadRequestException(BookingMessages.EVENT_ENDED);
    case 'REGISTRATION_CLOSED':
      throw new BadRequestException(BookingMessages.REGISTRATION_CLOSED);
    case 'OWN_EVENT':
      throw new ForbiddenException(BookingMessages.OWN_EVENT);
    case 'TICKET_TYPE_INVALID':
      throw new BadRequestException(BookingMessages.TICKET_TYPE_INVALID);
    case 'NOT_ON_SALE':
      throw new BadRequestException(BookingMessages.NOT_ON_SALE);
    case 'SOLD_OUT':
      throw new ConflictException(BookingMessages.SOLD_OUT);
    case 'TOO_MANY_PENDING':
      throw new ConflictException(BookingMessages.TOO_MANY_PENDING);
    case 'NOT_FOUND':
      throw new NotFoundException(BookingMessages.NOT_FOUND);
    case 'NOT_PENDING':
      throw new ConflictException(BookingMessages.NOT_PENDING);
  }
}
