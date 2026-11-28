import type { TicketType } from '../../../generated/prisma/client';

const NON_NULLABLE_FIELDS = ['name', 'price', 'quantity', 'isActive'] as const;

export function stripNullRequired<T extends object>(dto: T): T {
  const data = { ...dto } as Record<string, unknown>;

  for (const key of NON_NULLABLE_FIELDS) {
    if (data[key] === null) {
      delete data[key];
    }
  }

  return data as T;
}

export function toView(ticketType: TicketType, now: Date = new Date()) {
  const available = Math.max(0, ticketType.quantity - ticketType.sold);

  const started = !ticketType.saleStartsAt || ticketType.saleStartsAt <= now;
  const notEnded = !ticketType.saleEndsAt || ticketType.saleEndsAt > now;

  return {
    ...ticketType,
    price: Number(ticketType.price),
    available,
    isOnSale: ticketType.isActive && started && notEnded && available > 0,
  };
}
