import { ObjectType } from '@nestjs/graphql';
import { Paginated } from '../../../common/dtos/paginated.dto';
import { ManagedTicketDto } from './managed-ticket.dto';
import { TicketDto } from './ticket.dto';

@ObjectType()
export class PaginatedTicketsDto extends Paginated(TicketDto) {}

@ObjectType()
export class PaginatedManagedTicketsDto extends Paginated(ManagedTicketDto) {}
