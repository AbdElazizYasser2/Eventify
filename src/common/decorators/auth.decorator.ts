import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { UserRole } from '../../generated/prisma/enums';
import { ROLES_KEY } from '../constants/roles.constant';
import { GqlAuthGuard } from '../guards/gql-auth.guard';
import { RoleGuard } from '../guards/role.guard';

export function Auth(...roles: UserRole[]) {
  return applyDecorators(
    SetMetadata(ROLES_KEY, roles),
    UseGuards(GqlAuthGuard, RoleGuard),
  );
}
