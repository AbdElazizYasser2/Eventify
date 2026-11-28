import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { UserRole, UserStatus } from '../../generated/prisma/enums';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { AuthMessages } from '../constants/messages.constant';
import { ROLES_KEY } from '../constants/roles.constant';

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles?.length) {
      return true;
    }

    const { req } = GqlExecutionContext.create(context).getContext();

    if (!req?.user) {
      throw new ForbiddenException(AuthMessages.USER_NOT_AUTHENTICATED);
    }

    const dbUser = await this.prisma.user.findUnique({
      where: { id: req.user.id },
      select: { role: true, status: true },
    });

    if (
      !dbUser ||
      dbUser.status !== UserStatus.ACTIVE ||
      !requiredRoles.includes(dbUser.role)
    ) {
      throw new ForbiddenException(AuthMessages.INSUFFICIENT_PERMISSIONS);
    }

    req.user.role = dbUser.role;

    return true;
  }
}
