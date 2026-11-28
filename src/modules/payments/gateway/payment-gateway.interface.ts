export interface CheckoutInput {
  paymentId: string;
  amountCents: number;
  currency: string;
  items: { name: string; unitAmountCents: number; quantity: number }[];
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
  };
}

export interface PaymentGateway {
  createCheckout(input: CheckoutInput): Promise<{ checkoutUrl: string }>;
  refund(input: { transactionId: string; amountCents: number }): Promise<void>;
}

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export class GatewayError extends Error {}
