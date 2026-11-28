import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { GqlArgumentsHost } from '@nestjs/graphql';
import { GraphQLError } from 'graphql';
import { mapPrismaError } from './prisma-error.map';

const CODE_BY_STATUS: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  408: 'REQUEST_TIMEOUT',
  409: 'CONFLICT',
  429: 'TOO_MANY_REQUESTS',
};

function isPrismaError(err: unknown): err is { code: string } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as { code: unknown }).code === 'string' &&
    /^P\d{4}$/.test((err as { code: string }).code)
  );
}

@Catch()
export class GqlExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    if (host.getType<string>() !== 'graphql') {
      return super.catch(exception, host);
    }

    const info = GqlArgumentsHost.create(host).getInfo();
    const operation = `${info.parentType.name}.${info.fieldName}`;

    const httpException =
      exception instanceof HttpException
        ? exception
        : isPrismaError(exception)
          ? mapPrismaError(exception.code)
          : null;

    if (!httpException) {
      this.logger.error(
        `${operation} unexpected error`,
        exception instanceof Error ? exception.stack : String(exception),
      );

      return new GraphQLError('Internal server error', {
        extensions: { code: 'INTERNAL_SERVER_ERROR' },
      });
    }

    const status = httpException.getStatus();
    const response = httpException.getResponse();

    const message =
      typeof response === 'string'
        ? response
        : ((response as { message?: string | string[] }).message ??
          httpException.message);

    const errors =
      typeof response === 'object'
        ? (response as { errors?: string[] }).errors
        : undefined;

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(`${operation} failed: ${String(message)}`);
    }

    return new GraphQLError(
      Array.isArray(message) ? message.join(', ') : message,
      {
        extensions: {
          code: CODE_BY_STATUS[status] ?? 'INTERNAL_SERVER_ERROR',
          statusCode: status,
          ...(errors ? { errors } : {}),
        },
      },
    );
  }
}
