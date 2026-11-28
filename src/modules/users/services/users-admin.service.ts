import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { UserMessages } from '../../../common/constants/messages.constant';
import type { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import type { PaginationParams } from '../../../common/interfaces/pagination.interface';
import {
  buildPaginatedResult,
  getSkipTake,
} from '../../../common/utils/pagination.util';
import { hasPrismaCode } from '../../../common/utils/prisma-error.util';
import type { Prisma } from '../../../generated/prisma/client';
import { UserRole, UserStatus } from '../../../generated/prisma/enums';
import { AuthTokenService } from '../../auth/services/auth-token.service';
import { AdminUsersFilterDto } from '../dtos/admin-users-filter.dto';
import { toUserView } from '../helpers/users.utils';
import { UsersRepository } from '../users.repository';

@Injectable()
export class UsersAdminService {
  private readonly logger = new Logger(UsersAdminService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly authTokenService: AuthTokenService,
  ) {}

  async findAll(pagination: PaginationParams, filter?: AdminUsersFilterDto) {
    const search = filter?.search?.trim();

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(filter?.status ? { status: filter.status } : {}),
      ...(filter?.role ? { role: filter.role } : {}),
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' as const } },
              { firstName: { contains: search, mode: 'insensitive' as const } },
              { lastName: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.usersRepository.findMany({ where, ...getSkipTake(pagination) }),
      this.usersRepository.count(where),
    ]);

    return buildPaginatedResult(items.map(toUserView), total, pagination);
  }

  async findOne(id: string) {
    const user = await this.usersRepository.findProfile(id);

    if (!user) {
      throw new NotFoundException(UserMessages.NOT_FOUND);
    }

    return toUserView(user);
  }

  async setStatus(admin: AuthenticatedUser, id: string, status: UserStatus) {
    if (admin.id === id) {
      throw new ForbiddenException(UserMessages.CANNOT_MODIFY_SELF);
    }

    const target = await this.usersRepository.findProfile(id);

    if (!target) {
      throw new NotFoundException(UserMessages.NOT_FOUND);
    }

    if (target.role === UserRole.ADMIN) {
      throw new ForbiddenException(UserMessages.CANNOT_MODIFY_ADMIN);
    }

    let updated;

    try {
      updated = await this.usersRepository.setStatus(id, status);
    } catch (error) {
      if (hasPrismaCode(error, 'P2025')) {
        throw new NotFoundException(UserMessages.NOT_FOUND);
      }
      throw error;
    }

    if (status !== UserStatus.ACTIVE) {
      await this.authTokenService.revokeAllForUser(id);
    }

    this.logger.log(`Admin ${admin.id} set user ${id} to ${status}`);

    return toUserView(updated);
  }
}
