import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { UserMessages } from '../../../common/constants/messages.constant';
import { AuthTokenService } from '../../auth/services/auth-token.service';
import { PasswordService } from '../../auth/services/password.service';
import { UsersRepository } from '../users.repository';

@Injectable()
export class UsersAccountService {
  private readonly logger = new Logger(UsersAccountService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordService: PasswordService,
    private readonly authTokenService: AuthTokenService,
  ) {}

  async deleteMine(userId: string, password: string): Promise<string> {
    const user = await this.usersRepository.findForPassword(userId);

    if (!user) {
      throw new NotFoundException(UserMessages.NOT_FOUND);
    }

    if (!(await this.passwordService.compare(password, user.passwordHash))) {
      throw new BadRequestException(UserMessages.WRONG_PASSWORD);
    }

    const outcome = await this.usersRepository.anonymize(userId);

    switch (outcome) {
      case 'NOT_FOUND':
        throw new NotFoundException(UserMessages.NOT_FOUND);
      case 'HAS_BOOKINGS':
        throw new ConflictException(UserMessages.HAS_ACTIVE_BOOKINGS);
      case 'HAS_EVENTS':
        throw new ConflictException(UserMessages.HAS_ACTIVE_EVENTS);
      case 'DELETED':
        break;
    }

    try {
      await this.authTokenService.revokeAllForUser(userId);
    } catch (err) {
      this.logger.error(`Failed to revoke sessions of user ${userId}`, err);
    }

    return UserMessages.ACCOUNT_DELETED;
  }
}
