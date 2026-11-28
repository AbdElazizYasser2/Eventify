import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../../common/decorators/auth.decorator';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationArgs } from '../../common/dtos/pagination-args.dto';
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe';
import { UserRole } from '../../generated/prisma/enums';
import { ApplyOrganizerDto } from './dtos/apply-organizer.dto';
import { OrganizerDto } from './dtos/organizer.dto';
import { OrganizersFilterDto } from './dtos/organizers-filter.dto';
import { PaginatedOrganizersDto } from './dtos/paginated-organizers.dto';
import { RejectOrganizerDto } from './dtos/reject-organizer.dto';
import { UpdateOrganizerDto } from './dtos/update-organizer.dto';
import { OrganizersService } from './organizers.service';

@Resolver(() => OrganizerDto)
export class OrganizersResolver {
  constructor(private readonly organizersService: OrganizersService) {}

  @Mutation(() => OrganizerDto)
  @Auth()
  applyAsOrganizer(
    @CurrentUser() user: AuthenticatedUser,
    @Args('input') input: ApplyOrganizerDto,
  ) {
    return this.organizersService.apply(user.id, input);
  }

  @Query(() => OrganizerDto, { nullable: true })
  @Auth()
  myOrganizerProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.organizersService.findMine(user.id);
  }

  @Mutation(() => OrganizerDto)
  @Auth(UserRole.ORGANIZER)
  updateMyOrganizerProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Args('input') input: UpdateOrganizerDto,
  ) {
    return this.organizersService.updateMine(user.id, input);
  }

  @Query(() => PaginatedOrganizersDto)
  @Auth(UserRole.ADMIN)
  organizers(
    @Args() pagination: PaginationArgs,
    @Args('filter', { type: () => OrganizersFilterDto, nullable: true })
    filter?: OrganizersFilterDto,
  ) {
    return this.organizersService.findAll(pagination, filter?.status);
  }

  @Mutation(() => OrganizerDto)
  @Auth(UserRole.ADMIN)
  approveOrganizer(@Args('id', ParseIdPipe) id: string) {
    return this.organizersService.approve(id);
  }

  @Mutation(() => OrganizerDto)
  @Auth(UserRole.ADMIN)
  rejectOrganizer(
    @Args('id', ParseIdPipe) id: string,
    @Args('input') input: RejectOrganizerDto,
  ) {
    return this.organizersService.reject(id, input.reason);
  }

  @Mutation(() => OrganizerDto)
  @Auth(UserRole.ADMIN)
  suspendOrganizer(@Args('id', ParseIdPipe) id: string) {
    return this.organizersService.suspend(id);
  }
}
