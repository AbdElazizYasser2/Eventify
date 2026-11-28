export type TxFailure =
  | 'EVENT_STATE'
  | 'TOO_MANY'
  | 'CAPACITY'
  | 'NOT_FOUND'
  | 'BELOW_SOLD'
  | 'LAST_ACTIVE'
  | 'HAS_SALES';

export type TxResult<T> =
  { ok: true; value: T } | { ok: false; reason: TxFailure };

export interface TicketTypeChanges {
  name?: string;
  description?: string | null;
  price?: number;
  quantity?: number;
  saleStartsAt?: Date | null;
  saleEndsAt?: Date | null;
  isActive?: boolean;
}
