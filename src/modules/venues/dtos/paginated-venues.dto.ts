import { ObjectType } from '@nestjs/graphql';
import { Paginated } from '../../../common/dtos/paginated.dto';
import { VenueDto } from './venue.dto';

@ObjectType()
export class PaginatedVenuesDto extends Paginated(VenueDto) {}
