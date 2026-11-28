import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';

import { AuthRepository } from './auth.repository';

import { AuthResponseDto } from './dtos/auth-response.dto';
import { LoginDto } from './dtos/login.dto';
import { RegisterDto } from './dtos/register.dto';

import { AuthMessages } from '../../common/constants/messages.constant';

import { AuthTokenService } from './services/auth-token.service';
import { PasswordResetService } from './services/password-reset.service';
import { PasswordService } from './services/password.service';

import { welcomeTemplate } from '../../infrastructure/mails/templates/welcome.template';
import { SendEmailProducer } from '../../infrastructure/queues/send-email.producer';
import { SendEmailJob } from '../../infrastructure/queues/send-email.queue';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly authRepository: AuthRepository,
    private readonly passwordService: PasswordService,
    private readonly authTokenService: AuthTokenService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailProducer: SendEmailProducer,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const email = dto.email.toLowerCase();

    const existingUser = await this.authRepository.findByEmail(email);

    if (existingUser) {
      throw new ConflictException(AuthMessages.EMAIL_ALREADY_REGISTERED);
    }

    const hashedPassword = await this.passwordService.hash(dto.password);

    let user: Awaited<ReturnType<AuthRepository['createUser']>>;

    try {
      user = await this.authRepository.createUser({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email,
        passwordHash: hashedPassword,
        ...(dto.phone ? { phone: dto.phone } : {}),
      });
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          AuthMessages.EMAIL_OR_PHONE_ALREADY_REGISTERED,
        );
      }

      throw error;
    }

    const accessToken = await this.authTokenService.generate(user);

    await this.queueWelcomeEmail(user.email, user.firstName);

    return {
      message: AuthMessages.ACCOUNT_CREATED,
      accessToken,
      user,
    };
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const email = dto.email.toLowerCase();

    const user = await this.authRepository.findForLogin(email);

    if (!user) {
      throw new UnauthorizedException(AuthMessages.INVALID_CREDENTIALS);
    }

    const isPasswordValid = await this.passwordService.compare(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException(AuthMessages.INVALID_CREDENTIALS);
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException(AuthMessages.ACCOUNT_INACTIVE);
    }

    const accessToken = await this.authTokenService.generate(user);

    return {
      message: AuthMessages.LOGIN_SUCCESS,
      accessToken,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    };
  }

  async logout(token: string, userId: string): Promise<string> {
    await this.authTokenService.revoke(token, userId);

    return AuthMessages.LOGOUT_SUCCESS;
  }

  async forgotPassword(email: string): Promise<string> {
    return this.passwordResetService.forgotPassword(email);
  }

  async resetPassword(token: string, newPassword: string): Promise<string> {
    return this.passwordResetService.resetPassword(token, newPassword);
  }

  private async queueWelcomeEmail(
    email: string,
    firstName: string,
  ): Promise<void> {
    try {
      await this.emailProducer.send(SendEmailJob.WELCOME, {
        to: email,
        subject: 'Welcome to Eventify',
        html: welcomeTemplate(firstName),
      });
    } catch (err) {
      this.logger.error(AuthMessages.WELCOME_EMAIL_QUEUE_FAILED, err);
    }
  }
}
