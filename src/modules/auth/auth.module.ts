import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import { GqlAuthGuard } from './../../common/guards/gql-auth.guard';
import { AuthRepository } from './auth.repository';
import { AuthService } from './auth.service';

import { AuthTokenService } from './services/auth-token.service';
import { PasswordResetService } from './services/password-reset.service';
import { PasswordService } from './services/password.service';

import { GenerateTokenService } from '../../common/config/generate-token.service';
import { RoleGuard } from '../../common/guards/role.guard';
import { RedisModule } from '../../infrastructure/cache/redis.module';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { SendEmailModule } from '../../infrastructure/queues/send-email.module';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    SendEmailModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
    }),
  ],
  providers: [
    AuthService,
    AuthRepository,
    PasswordService,
    AuthTokenService,
    PasswordResetService,
    GenerateTokenService,
    GqlAuthGuard,
  ],
  exports: [
    AuthService,
    AuthTokenService,
    GqlAuthGuard,
    JwtModule,
    RoleGuard,
    PasswordService,
  ],
})
export class AuthModule {}
