import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { RedisService } from '../infrastructure/cache/redis.service';
import { PrismaService } from '../infrastructure/prisma/prisma.service';

const CHECK_TIMEOUT_MS = 2_000;

type Status = 'up' | 'down';

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  async check() {
    const [database, redis] = await Promise.all([
      this.probe('database', async () => {
        await this.prisma.$queryRaw`SELECT 1`;
      }),
      this.probe('redis', async () => {
        const key = `health:ping:${randomUUID()}`;
        const value = Date.now();

        await this.redisService.set(key, value, 10);

        if ((await this.redisService.get<number>(key)) !== value) {
          throw new Error('Redis read-back mismatch');
        }

        await this.redisService.del(key);
      }),
    ]);

    return {
      status: database === 'up' && redis === 'up' ? 'ok' : 'error',
      checks: { database, redis },
    };
  }

  private async probe(
    name: string,
    check: () => Promise<void>,
  ): Promise<Status> {
    try {
      await withTimeout(check(), CHECK_TIMEOUT_MS);
      return 'up';
    } catch (err) {
      this.logger.warn(
        `Health check "${name}" failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      return 'down';
    }
  }
}
