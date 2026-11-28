import {
  BadRequestException,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';

function flattenErrors(errors: ValidationError[], parent = ''): string[] {
  return errors.flatMap((err) => {
    const path = parent ? `${parent}.${err.property}` : err.property;
    const own = Object.values(err.constraints ?? {});
    const nested = err.children?.length
      ? flattenErrors(err.children, path)
      : [];
    return [...own, ...nested];
  });
}

export const appValidationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) =>
    new BadRequestException({
      message: 'Validation failed',
      errors: flattenErrors(errors),
    }),
});
