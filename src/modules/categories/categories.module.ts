import { Module } from '@nestjs/common';
import { RedisModule } from '../../infrastructure/cache/redis.module';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { CategoriesRepository } from './categories.repository';
import { CategoriesResolver } from './categories.resolver';
import { CategoriesService } from './categories.service';

@Module({
  imports: [AuthModule, PrismaModule, RedisModule],
  providers: [CategoriesResolver, CategoriesService, CategoriesRepository],
  exports: [CategoriesService],
})
export class CategoriesModule {}
