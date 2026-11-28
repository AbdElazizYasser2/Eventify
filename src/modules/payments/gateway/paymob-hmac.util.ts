import { createHmac, timingSafeEqual } from 'crypto';

export interface PaymobTransaction {
  id?: number;
  amount_cents?: number;
  created_at?: string;
  currency?: string;
  error_occured?: boolean;
  has_parent_transaction?: boolean;
  integration_id?: number;
  is_3d_secure?: boolean;
  is_auth?: boolean;
  is_capture?: boolean;
  is_refunded?: boolean;
  is_refund?: boolean;
  is_standalone_payment?: boolean;
  is_voided?: boolean;
  is_void?: boolean;
  owner?: number;
  pending?: boolean;
  success?: boolean;
  order?: { id?: number; merchant_order_id?: string | number | null };
  source_data?: { pan?: string; sub_type?: string; type?: string };
  data?: { message?: string };
}

export function verifyPaymobHmac(
  obj: PaymobTransaction,
  received: unknown,
  secret: string,
): boolean {
  if (typeof received !== 'string' || !/^[0-9a-f]{128}$/i.test(received)) {
    return false;
  }

  const concatenated = [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    obj.order?.id,
    obj.owner,
    obj.pending,
    obj.source_data?.pan,
    obj.source_data?.sub_type,
    obj.source_data?.type,
    obj.success,
  ].join('');

  const expected = createHmac('sha512', secret)
    .update(concatenated)
    .digest('hex');

  return timingSafeEqual(
    Buffer.from(expected, 'hex'),
    Buffer.from(received, 'hex'),
  );
}
