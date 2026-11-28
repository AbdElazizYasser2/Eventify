import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Observable, tap } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('GraphQL');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType<string>() !== 'graphql') {
      return next.handle();
    }

    const gqlCtx = GqlExecutionContext.create(context);
    const info = gqlCtx.getInfo();
    const requestId: string = gqlCtx.getContext().req?.id ?? '-';
    const operation = `${info.parentType.name}.${info.fieldName}`;
    const start = Date.now();

    return next.handle().pipe(
      tap({
        next: () =>
          this.logger.log(
            `[${requestId}] ${operation} ${Date.now() - start}ms`,
          ),
        error: (err: Error) =>
          this.logger.warn(
            `[${requestId}] ${operation} failed after ${Date.now() - start}ms: ${err.message}`,
          ),
      }),
    );
  }
}
