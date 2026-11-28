import type { Prisma } from '../../../generated/prisma/client';
import type { TICKET_INCLUDE } from './tickets.constants';

export type TicketWithRefs = Prisma.TicketGetPayload<{
  include: typeof TICKET_INCLUDE;
}>;
