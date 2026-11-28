import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { createHash, randomBytes } from 'crypto';

import { resetPasswordTemplate } from '../../../infrastructure/mails/templates/reset-password.template';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service';
import { SendEmailProducer } from '../../../infrastructure/queues/send-email.producer';
import { SendEmailJob } from '../../../infrastructure/queues/send-email.queue';
import { AuthTokenService } from './auth-token.service';
import { PasswordService } from './password.service';

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly emailProducer: SendEmailProducer,
    private readonly config: ConfigService,
    private readonly authTokenService: AuthTokenService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async forgotPassword(email: string): Promise<string> {
    const lowerEmail = email.toLowerCase();

    const response =
      'If an account exists with this email, a reset link has been sent.';

    const user = await this.prisma.user.findUnique({
      where: { email: lowerEmail },
      select: { id: true },
    });

    if (!user) {
      return response;
    }

    const frontendUrl = this.config.get<string>('FRONTEND_URL');

    if (!frontendUrl) {
      throw new InternalServerErrorException('FRONTEND_URL is not configured');
    }

    const token = randomBytes(32).toString('hex');

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: this.hashToken(token),
        resetTokenExpiry: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    const resetLink = `${frontendUrl}/reset-password?token=${token}`;

    try {
      await this.emailProducer.send(SendEmailJob.RESET_PASSWORD, {
        to: lowerEmail,
        subject: 'Reset Password',
        html: resetPasswordTemplate(resetLink),
        text: `Click here to reset your password: ${resetLink}`,
      });
    } catch (err) {
      this.logger.error('Failed to queue reset password email', err);
    }

    return response;
  }

  async resetPassword(token: string, newPassword: string): Promise<string> {
    const hashedToken = this.hashToken(token);

    const user = await this.prisma.user.findFirst({
      where: {
        resetToken: hashedToken,
        resetTokenExpiry: { gt: new Date() },
      },
      select: { id: true },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const hashedPassword = await this.passwordService.hash(newPassword);

    const result = await this.prisma.user.updateMany({
      where: {
        id: user.id,
        resetToken: hashedToken,
        resetTokenExpiry: { gt: new Date() },
      },
      data: {
        passwordHash: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null,
      },
    });

    if (result.count === 0) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    await this.authTokenService.revokeAllForUser(user.id);
    return 'Your password has been updated successfully';
  }
}
