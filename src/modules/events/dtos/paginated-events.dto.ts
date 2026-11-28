import { ObjectType } from '@nestjs/graphql';
import { Paginated } from '../../../common/dtos/paginated.dto';
import { EventDto } from './event.dto';
import { ManagedEventDto } from './managed-event.dto';

@ObjectType()
export class PaginatedEventsDto extends Paginated(EventDto) {}

@ObjectType()
export class PaginatedManagedEventsDto extends Paginated(ManagedEventDto) {}
