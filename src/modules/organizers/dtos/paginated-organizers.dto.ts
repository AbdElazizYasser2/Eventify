import { ObjectType } from '@nestjs/graphql';
import { Paginated } from '../../../common/dtos/paginated.dto';
import { OrganizerDto } from './organizer.dto';

@ObjectType()
export class PaginatedOrganizersDto extends Paginated(OrganizerDto) {}
