import { ObjectType } from '@nestjs/graphql';
import { Paginated } from '../../../common/dtos/paginated.dto';
import { AdminUserDto } from './user-profile.dto';

@ObjectType()
export class PaginatedUsersDto extends Paginated(AdminUserDto) {}
