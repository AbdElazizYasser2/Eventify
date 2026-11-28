import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'crypto';
import { UserMessages } from '../../../common/constants/messages.constant';
import { UserStatus } from '../../../generated/prisma/enums';
import { RedisService } from '../../../infrastructure/cache/redis.service';
import { emailVerificationTemplate } from '../../../infrastructure/mails/templates/email-verification.template';
import { passwordChangedTemplate } from '../../../infrastructure/mails/templates/password-changed.template';
import { SendEmailProducer } from '../../../infrastructure/queues/send-email.producer';
import { SendEmailJob } from '../../../infrastructure/queues/send-email.queue';
import { AuthTokenService } from '../../auth/services/auth-token.service';
import { PasswordService } from '../../auth/services/password.service';
import { ChangePasswordDto } from '../dtos/change-password.dto';
import {
  VERIFICATION_TOKEN_PATTERN,
  VERIFICATION_TTL_SECONDS,
} from '../helpers/users.constants';
import { UsersRepository } from '../users.repository';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class UsersSecurityService {
  private readonly logger = new Logger(UsersSecurityService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordService: PasswordService,
    private readonly authTokenService: AuthTokenService,
    private readonly redisService: RedisService,
    private readonly emailProducer: SendEmailProducer,
    private readonly config: ConfigService,
  ) {}

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.usersRepository.findForPassword(userId);

    if (!user) {
      throw new NotFoundException(UserMessages.NOT_FOUND);
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException(UserMessages.ACCOUNT_INACTIVE);
    }

    if (
      !(await this.passwordService.compare(
        dto.currentPassword,
        user.passwordHash,
      ))
    ) {
      throw new BadRequestException(UserMessages.WRONG_PASSWORD);
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(UserMessages.SAME_PASSWORD);
    }

    await this.usersRepository.setPassword(
      userId,
      await this.passwordService.hash(dto.newPassword),
    );

    try {
      await this.authTokenService.revokeAllForUser(userId);
    } catch (err) {
      this.logger.error(`Failed to revoke sessions of user ${userId}`, err);
    }

    const accessToken = await this.authTokenService.generate({
      id: user.id,
      email: user.email,
    });

    try {
      await this.emailProducer.send(SendEmailJob.PASSWORD_CHANGED, {
        to: user.email,
        subject: 'Your password was changed',
        html: passwordChangedTemplate(user.firstName),
      });
    } catch (err) {
      this.logger.error('Failed to queue password-changed email', err);
    }

    return { message: UserMessages.PASSWORD_CHANGED, accessToken };
  }

  async requestEmailVerification(userId: string): Promise<string> {
    const user = await this.usersRepository.findForVerification(userId);

    if (!user) {
      throw new NotFoundException(UserMessages.NOT_FOUND);
    }

    if (user.emailVerifiedAt) {
      throw new ConflictException(UserMessages.EMAIL_ALREADY_VERIFIED);
    }

    const frontendUrl = this.config.get<string>('FRONTEND_URL');

    if (!frontendUrl) {
      throw new InternalServerErrorException('FRONTEND_URL is not configured');
    }

    const token = randomBytes(32).toString('hex');
    const hash = hashToken(token);
    const userKey = `email-verify-user:${userId}`;

    const previous = await this.redisService.get<string>(userKey);

    if (previous) {
      await this.redisService.del(`email-verify:${previous}`);
    }

    await this.redisService.set(
      `email-verify:${hash}`,
      userId,
      VERIFICATION_TTL_SECONDS,
    );
    await this.redisService.set(userKey, hash, VERIFICATION_TTL_SECONDS);

    try {
      await this.emailProducer.send(SendEmailJob.EMAIL_VERIFICATION, {
        to: user.email,
        subject: 'Verify your email',
        html: emailVerificationTemplate(
          user.firstName,
          `${frontendUrl.replace(/\/+$/, '')}/verify-email?token=${token}`,
        ),
      });
    } catch (err) {
      this.logger.error('Failed to queue verification email', err);
      throw new ServiceUnavailableException(
        UserMessages.VERIFICATION_UNAVAILABLE,
      );
    }

    return UserMessages.VERIFICATION_SENT;
  }

  async verifyEmail(token: string): Promise<string> {
    if (!VERIFICATION_TOKEN_PATTERN.test(token)) {
      throw new BadRequestException(UserMessages.INVALID_VERIFICATION);
    }

    const hash = hashToken(token.toLowerCase());
    const userId = await this.redisService.get<string>(`email-verify:${hash}`);

    if (!userId) {
      throw new BadRequestException(UserMessages.INVALID_VERIFICATION);
    }

    await this.usersRepository.markEmailVerified(userId);

    await this.redisService.del(`email-verify:${hash}`);
    await this.redisService.del(`email-verify-user:${userId}`);

    return UserMessages.EMAIL_VERIFIED;
  }
}
