import { ObjectType } from '@nestjs/graphql';
import { Paginated } from '../../../common/dtos/paginated.dto';
import { BookingDto } from './booking.dto';

@ObjectType()
export class PaginatedBookingsDto extends Paginated(BookingDto) {}
