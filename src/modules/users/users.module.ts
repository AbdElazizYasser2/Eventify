import { Module } from '@nestjs/common';
import { RedisModule } from '../../infrastructure/cache/redis.module';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { SendEmailModule } from '../../infrastructure/queues/send-email.module';
import { CloudinaryModule } from '../../infrastructure/storage/cloudinary.module';
import { AuthModule } from '../auth/auth.module';
import { UsersAccountService } from './services/users-account.service';
import { UsersAdminService } from './services/users-admin.service';
import { UsersProfileService } from './services/users-profile.service';
import { UsersSecurityService } from './services/users-security.service';
import { UsersRepository } from './users.repository';
import { UsersResolver } from './users.resolver';
import { UsersService } from './users.service';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    RedisModule,
    SendEmailModule,
    CloudinaryModule,
  ],
  providers: [
    UsersResolver,
    UsersService,
    UsersRepository,
    UsersProfileService,
    UsersSecurityService,
    UsersAccountService,
    UsersAdminService,
  ],
  exports: [UsersService],
})
export class UsersModule {}
