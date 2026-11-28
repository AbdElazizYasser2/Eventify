import { ObjectType } from '@nestjs/graphql';
import { Paginated } from '../../../common/dtos/paginated.dto';
import { AdminBookingDto } from './admin-booking.dto';
import { AdminPaymentDto } from './admin-payment.dto';

@ObjectType()
export class PaginatedAdminPaymentsDto extends Paginated(AdminPaymentDto) {}

@ObjectType()
export class PaginatedAdminBookingsDto extends Paginated(AdminBookingDto) {}
