import { ObjectType } from '@nestjs/graphql';
import { Paginated } from '../../../common/dtos/paginated.dto';
import { NotificationDto } from './notification.dto';

@ObjectType()
export class PaginatedNotificationsDto extends Paginated(NotificationDto) {}
