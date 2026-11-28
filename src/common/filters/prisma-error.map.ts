import {
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { AuthMessages } from '../constants/messages.constant';

export function mapPrismaError(code: string): HttpException {
  switch (code) {
    case 'P2002':
      return new ConflictException(AuthMessages.RESOURCE_EXISTS);
    case 'P2025':
      return new NotFoundException(AuthMessages.RESOURCE_NOT_FOUND);
    case 'P2003':
      return new ConflictException(AuthMessages.RELATED_RESOURCE);
    default:
      return new InternalServerErrorException(AuthMessages.DATABASE_ERROR);
  }
}
