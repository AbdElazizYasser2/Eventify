import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { createThrottlerStorage } from './redis-throttler-storage';

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          { name: 'short', ttl: 1_000, limit: 3 },
          { name: 'medium', ttl: 10_000, limit: 20 },
          { name: 'long', ttl: 60_000, limit: 100 },
        ],
        storage: createThrottlerStorage(config),
      }),
    }),
  ],
  exports: [ThrottlerModule],
})
export class ThrottlingModule {}
