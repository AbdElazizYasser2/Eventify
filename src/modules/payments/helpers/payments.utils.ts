import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PaymentMessages } from '../../../common/constants/messages.constant';
import type { Payment, Prisma } from '../../../generated/prisma/client';
import { PaymentMethod } from '../../../generated/prisma/enums';
import type { PaymentResult } from './payments.types';

export function toCents(amount: Prisma.Decimal): number {
  return amount.mul(100).round().toNumber();
}

export function toPaymentView(payment: Payment) {
  return {
    id: payment.id,
    bookingId: payment.bookingId,
    paymentMethod: payment.paymentMethod,
    status: payment.status,
    amount: Number(payment.amount),
    currency: payment.currency,
    paidAt: payment.paidAt,
    failedAt: payment.failedAt,
    refundedAt: payment.refundedAt,
    failureReason: payment.failureReason,
    createdAt: payment.createdAt,
  };
}

export function methodFromSource(
  type: string | undefined,
): PaymentMethod | null {
  switch (type?.toLowerCase()) {
    case 'card':
      return PaymentMethod.CARD;
    case 'wallet':
      return PaymentMethod.WALLET;
    default:
      return null;
  }
}

export function unwrapPayment<T>(result: PaymentResult<T>): T {
  if (result.ok) {
    return result.value;
  }

  switch (result.reason) {
    case 'NOT_FOUND':
      throw new NotFoundException(PaymentMessages.BOOKING_NOT_FOUND);
    case 'NOT_PAYABLE':
      throw new ConflictException(PaymentMessages.NOT_PAYABLE);
    case 'EXPIRING':
      throw new BadRequestException(PaymentMessages.EXPIRING);
    case 'TOO_MANY_ATTEMPTS':
      throw new ConflictException(PaymentMessages.TOO_MANY_ATTEMPTS);
    case 'ACCOUNT_INACTIVE':
      throw new ForbiddenException(PaymentMessages.ACCOUNT_INACTIVE);
  }
}
