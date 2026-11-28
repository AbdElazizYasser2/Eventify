import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import {
  buildCorsOptions,
  parseTrustProxyHops,
  resolveAllowedOrigins,
} from './common/config/http.config';
import { TrimPipe } from './common/pipes/trim.pipe';
import { appValidationPipe } from './common/pipes/validation.pipe';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');
  const isProd = config.get<string>('NODE_ENV') === 'production';

  app.enableShutdownHooks();

  const hops = parseTrustProxyHops(config.get<string>('TRUST_PROXY_HOPS'));
  app.set('trust proxy', hops);

  if (isProd && hops === 0) {
    logger.warn(
      'TRUST_PROXY_HOPS=0 in production. Behind a proxy every client will share the proxy IP and the rate limiter will count them together',
    );
  }

  app.use(
    helmet({
      contentSecurityPolicy: isProd ? undefined : false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  const origins = resolveAllowedOrigins(
    config.get<string>('CORS_ORIGINS'),
    config.get<string>('FRONTEND_URL'),
    isProd,
  );
  app.enableCors(buildCorsOptions(origins));
  logger.log(`CORS allowed origins: ${origins.join(', ')}`);

  app.useGlobalPipes(new TrimPipe(), appValidationPipe);

  const port = Number(config.get('PORT', 3000));
  await app.listen(port);
  logger.log(`Application is running on port ${port}`);
}
void bootstrap();
