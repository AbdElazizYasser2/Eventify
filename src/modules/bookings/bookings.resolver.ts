import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Throttle } from '@nestjs/throttler';
import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationArgs } from '../../common/dtos/pagination-args.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { UserRole } from '../../generated/prisma/enums';
import { BookingsService } from './bookings.service';
import { BookingDto } from './dtos/booking.dto';
import { BookingsFilterDto } from './dtos/bookings-filter.dto';
import { CreateBookingDto } from './dtos/create-booking.dto';
import { PaginatedBookingsDto } from './dtos/paginated-bookings.dto';

@Resolver(() => BookingDto)
export class BookingsResolver {
  constructor(private readonly bookingsService: BookingsService) {}

  @Mutation(() => BookingDto)
  @Auth()
  @Throttle({ short: { ttl: 60_000, limit: 5 } })
  createBooking(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
    @Args('input') input: CreateBookingDto,
  ) {
    return this.bookingsService.create(user.id, eventId, input);
  }

  @Query(() => PaginatedBookingsDto)
  @Auth()
  myBookings(
    @CurrentUser() user: AuthenticatedUser,
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => BookingsFilterDto, nullable: true })
    filter?: BookingsFilterDto,
  ) {
    return this.bookingsService.findMine(user.id, pagination, filter?.status);
  }

  @Query(() => BookingDto)
  @Auth()
  myBooking(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.bookingsService.findOneMine(user.id, id);
  }

  @Mutation(() => BookingDto)
  @Auth()
  cancelBooking(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.bookingsService.cancelMine(user.id, id);
  }

  @Query(() => PaginatedBookingsDto)
  @Auth(UserRole.ORGANIZER, UserRole.ADMIN)
  eventBookings(
    @CurrentUser() user: AuthenticatedUser,
    @Args('eventId', ParseIdPipe) eventId: string,
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => BookingsFilterDto, nullable: true })
    filter?: BookingsFilterDto,
  ) {
    return this.bookingsService.findByEvent(
      user,
      eventId,
      pagination,
      filter?.status,
    );
  }
}
