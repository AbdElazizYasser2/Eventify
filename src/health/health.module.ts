import { Module } from '@nestjs/common';
import { RedisModule } from '../infrastructure/cache/redis.module';
import { PrismaModule } from '../infrastructure/prisma/prisma.module';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

@Module({
  imports: [PrismaModule, RedisModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
