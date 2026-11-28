import type { TicketWithRefs } from './tickets.types';

export function toOwnerView(ticket: TicketWithRefs) {
  return {
    id: ticket.id,
    ticketCode: ticket.ticketCode,
    status: ticket.status,
    attendeeName: ticket.attendeeName,
    attendeeEmail: ticket.attendeeEmail,
    checkedInAt: ticket.checkedInAt,
    createdAt: ticket.createdAt,
    eventId: ticket.eventId,
    eventTitle: ticket.event.title,
    eventStartDate: ticket.event.startDate,
    eventEndDate: ticket.event.endDate,
    eventTimezone: ticket.event.timezone,
    ticketTypeName: ticket.bookingItem.ticketType.name,
    bookingId: ticket.bookingItem.booking.id,
    bookingNumber: ticket.bookingItem.booking.bookingNumber,
  };
}

export function toManagedView(ticket: TicketWithRefs) {
  return {
    id: ticket.id,
    status: ticket.status,
    attendeeName: ticket.attendeeName,
    attendeeEmail: ticket.attendeeEmail,
    checkedInAt: ticket.checkedInAt,
    ticketTypeName: ticket.bookingItem.ticketType.name,
    bookingNumber: ticket.bookingItem.booking.bookingNumber,
    createdAt: ticket.createdAt,
  };
}
