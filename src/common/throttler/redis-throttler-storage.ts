import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { Logger, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  ThrottlerStorage,
  ThrottlerStorageRecord,
} from '@nestjs/throttler';
import Redis from 'ioredis';

const LOG_EVERY_MS = 30_000;

export class FailOpenThrottlerStorage
  implements ThrottlerStorage, OnApplicationShutdown
{
  private readonly logger = new Logger('ThrottlerStorage');
  private lastLoggedAt = 0;

  constructor(
    private readonly inner: ThrottlerStorage,
    private readonly redis: Redis,
  ) {
    redis.on('error', (err) => this.logFailure(err));
  }

  async increment(
    ...args: Parameters<ThrottlerStorage['increment']>
  ): Promise<ThrottlerStorageRecord> {
    try {
      return await this.inner.increment(...args);
    } catch (err) {
      this.logFailure(err);

      return {
        totalHits: 0,
        timeToExpire: 0,
        isBlocked: false,
        timeToBlockExpire: 0,
      };
    }
  }

  async onApplicationShutdown() {
    await this.redis.quit().catch(() => this.redis.disconnect());
  }

  private logFailure(err: unknown) {
    const now = Date.now();

    if (now - this.lastLoggedAt < LOG_EVERY_MS) {
      return;
    }

    this.lastLoggedAt = now;
    this.logger.error(
      `Redis rate-limit storage unavailable, allowing requests: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
}

export function createThrottlerStorage(
  config: ConfigService,
): ThrottlerStorage {
  const redis = new Redis({
    host: config.get<string>('REDIS_HOST', 'localhost'),
    port: Number(config.get('REDIS_PORT', 6379)),
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    connectTimeout: 2_000,
    retryStrategy: (attempt) => Math.min(attempt * 200, 2_000),
  });

  return new FailOpenThrottlerStorage(
    new ThrottlerStorageRedisService(redis),
    redis,
  );
}
