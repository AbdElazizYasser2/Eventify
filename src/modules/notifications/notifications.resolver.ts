import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationArgs } from '../../common/dtos/pagination-args.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { NotificationDto } from './dtos/notification.dto';
import { NotificationsFilterDto } from './dtos/notifications-filter.dto';
import { PaginatedNotificationsDto } from './dtos/paginated-notifications.dto';
import { NotificationsService } from './notifications.service';

@Resolver(() => NotificationDto)
export class NotificationsResolver {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Query(() => PaginatedNotificationsDto)
  @Auth()
  myNotifications(
    @CurrentUser() user: AuthenticatedUser,
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => NotificationsFilterDto, nullable: true })
    filter?: NotificationsFilterDto,
  ) {
    return this.notificationsService.findMine(user.id, pagination, filter);
  }

  @Query(() => Int)
  @Auth()
  myUnreadNotificationsCount(@CurrentUser() user: AuthenticatedUser) {
    return this.notificationsService.unreadCount(user.id);
  }

  @Mutation(() => NotificationDto)
  @Auth()
  markNotificationRead(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.notificationsService.markRead(user.id, id);
  }

  @Mutation(() => Int)
  @Auth()
  markAllNotificationsRead(@CurrentUser() user: AuthenticatedUser) {
    return this.notificationsService.markAllRead(user.id);
  }

  @Mutation(() => String)
  @Auth()
  deleteNotification(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
  ) {
    return this.notificationsService.remove(user.id, id);
  }
}
