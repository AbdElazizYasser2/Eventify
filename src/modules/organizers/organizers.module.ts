import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { SendEmailModule } from '../../infrastructure/queues/send-email.module';
import { AuthModule } from '../auth/auth.module';
import { OrganizersRepository } from './organizers.repository';
import { OrganizersResolver } from './organizers.resolver';
import { OrganizersService } from './organizers.service';

@Module({
  imports: [AuthModule, PrismaModule, SendEmailModule],
  providers: [OrganizersResolver, OrganizersService, OrganizersRepository],
  exports: [OrganizersService],
})
export class OrganizersModule {}
