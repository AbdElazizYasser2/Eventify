import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Throttle } from '@nestjs/throttler';
import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationArgs } from '../../common/dtos/pagination-args.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { UserRole } from '../../generated/prisma/enums';
import { AdminUsersFilterDto } from './dtos/admin-users-filter.dto';
import { ChangePasswordResultDto } from './dtos/change-password-result.dto';
import { ChangePasswordDto } from './dtos/change-password.dto';
import { DeleteAccountDto } from './dtos/delete-account.dto';
import { PaginatedUsersDto } from './dtos/paginated-users.dto';
import { SetUserStatusDto } from './dtos/set-user-status.dto';
import { UpdateProfileDto } from './dtos/update-profile.dto';
import { AdminUserDto, UserProfileDto } from './dtos/user-profile.dto';
import { UsersService } from './users.service';

@Resolver(() => UserProfileDto)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => UserProfileDto)
  @Auth()
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getMe(user.id);
  }

  @Mutation(() => UserProfileDto)
  @Auth()
  updateMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Args('input') input: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(user.id, input);
  }

  @Mutation(() => ChangePasswordResultDto)
  @Auth()
  @Throttle({ short: { ttl: 60_000, limit: 5 } })
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Args('input') input: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(user.id, input);
  }

  @Mutation(() => String)
  @Auth()
  @Throttle({ short: { ttl: 60_000, limit: 3 } })
  requestEmailVerification(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.requestEmailVerification(user.id);
  }

  @Mutation(() => String)
  @Auth()
  @Throttle({ short: { ttl: 60_000, limit: 3 } })
  deleteMyAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Args('input') input: DeleteAccountDto,
  ) {
    return this.usersService.deleteMine(user.id, input.password);
  }

  @Mutation(() => String)
  @Throttle({ short: { ttl: 60_000, limit: 10 } })
  verifyEmail(@Args('token') token: string) {
    return this.usersService.verifyEmail(token);
  }

  @Query(() => PaginatedUsersDto)
  @Auth(UserRole.ADMIN)
  adminUsers(
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => AdminUsersFilterDto, nullable: true })
    filter?: AdminUsersFilterDto,
  ) {
    return this.usersService.findAll(pagination, filter);
  }

  @Query(() => AdminUserDto)
  @Auth(UserRole.ADMIN)
  adminUser(@Args('id', ParseIdPipe) id: string) {
    return this.usersService.findOne(id);
  }

  @Mutation(() => AdminUserDto)
  @Auth(UserRole.ADMIN)
  adminSetUserStatus(
    @CurrentUser() admin: AuthenticatedUser,
    @Args('id', ParseIdPipe) id: string,
    @Args('input') input: SetUserStatusDto,
  ) {
    return this.usersService.setStatus(admin, id, input.status);
  }
}
