import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  GatewayError,
  type CheckoutInput,
  type PaymentGateway,
} from './payment-gateway.interface';

const REQUEST_TIMEOUT_MS = 15_000;

interface PaymobTransactionResponse {
  success?: boolean | string;
}

function isSuccess(value: unknown): boolean {
  return value === true || value === 'true';
}

@Injectable()
export class PaymobGateway implements PaymentGateway {
  private readonly logger = new Logger(PaymobGateway.name);
  constructor(private readonly config: ConfigService) {}

  async createCheckout(input: CheckoutInput) {
    const secretKey = this.required('PAYMOB_SECRET_KEY');
    const publicKey = this.required('PAYMOB_PUBLIC_KEY');
    const apiUrl = this.required('PUBLIC_API_URL').replace(/\/+$/, '');
    const frontendUrl = this.required('FRONTEND_URL').replace(/\/+$/, '');

    const { firstName, lastName, email, phone } = input.customer;

    const data = await this.post<{ client_secret?: string }>(
      '/v1/intention/',
      {
        amount: input.amountCents,
        currency: input.currency,
        payment_methods: this.integrationIds(),
        items: input.items.map((item) => ({
          name: item.name.slice(0, 50),
          amount: item.unitAmountCents,
          description: item.name.slice(0, 100),
          quantity: item.quantity,
        })),
        billing_data: {
          first_name: firstName,
          last_name: lastName,
          email,
          phone_number: phone ?? 'NA',
        },
        customer: { first_name: firstName, last_name: lastName, email },

        special_reference: input.paymentId,
        notification_url: `${apiUrl}/payments/paymob/webhook`,
        redirection_url: `${frontendUrl}/payment/result`,
      },
      `Token ${secretKey}`,
    );

    if (!data.client_secret) {
      throw new GatewayError('Paymob did not return a client_secret');
    }

    const url = new URL('/unifiedcheckout/', this.baseUrl());
    url.searchParams.set('publicKey', publicKey);
    url.searchParams.set('clientSecret', data.client_secret);

    return { checkoutUrl: url.toString() };
  }

  async refund(input: { transactionId: string; amountCents: number }) {
    const transactionId = Number(input.transactionId);

    if (!Number.isSafeInteger(transactionId)) {
      throw new GatewayError('Invalid Paymob transaction id');
    }

    const { authorization, extraBody } = await this.refundAuth();

    try {
      const refund = await this.post<PaymobTransactionResponse>(
        '/api/acceptance/void_refund/refund',
        {
          ...extraBody,
          transaction_id: transactionId,
          amount_cents: input.amountCents,
        },
        authorization,
      );

      if (isSuccess(refund.success)) {
        return;
      }
    } catch (error) {
      this.logger.warn(`Refund call failed, trying void: ${String(error)}`);
    }

    const voided = await this.post<PaymobTransactionResponse>(
      '/api/acceptance/void_refund/void',
      { ...extraBody, transaction_id: transactionId },
      authorization,
    );

    if (!isSuccess(voided.success)) {
      throw new GatewayError(
        `Paymob refund and void both failed for transaction ${transactionId}`,
      );
    }
  }

  private baseUrl(): string {
    return this.config
      .get<string>('PAYMOB_BASE_URL', 'https://accept.paymob.com')
      .replace(/\/+$/, '');
  }

  private required(key: string): string {
    const value = this.config.get<string>(key);

    if (!value) {
      throw new GatewayError(`${key} is not configured`);
    }

    return value;
  }

  private integrationIds(): number[] {
    const ids = this.required('PAYMOB_INTEGRATION_IDS')
      .split(',')
      .map((id) => Number(id.trim()));

    if (ids.length === 0 || ids.some((id) => !Number.isInteger(id))) {
      throw new GatewayError('PAYMOB_INTEGRATION_IDS is invalid');
    }

    return ids;
  }

  private async refundAuth(): Promise<{
    authorization: string;
    extraBody: Record<string, string>;
  }> {
    const apiKey = this.config.get<string>('PAYMOB_API_KEY');

    if (!apiKey) {
      return {
        authorization: `Token ${this.required('PAYMOB_SECRET_KEY')}`,
        extraBody: {},
      };
    }

    const auth = await this.post<{ token?: string }>(
      '/api/auth/tokens',
      { api_key: apiKey },
      '',
    );

    if (!auth.token) {
      throw new GatewayError('Paymob did not return an auth token');
    }

    return {
      authorization: `Bearer ${auth.token}`,
      extraBody: { auth_token: auth.token },
    };
  }

  private async post<T>(
    path: string,
    body: unknown,
    authorization: string,
  ): Promise<T> {
    let response: Response;

    try {
      response = await fetch(`${this.baseUrl()}${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authorization ? { Authorization: authorization } : {}),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      throw new GatewayError(
        `Paymob request to ${path} failed: ${(error as Error).message}`,
      );
    }

    const text = await response.text();

    if (!response.ok) {
      throw new GatewayError(
        `Paymob ${path} responded ${response.status}: ${text.slice(0, 300)}`,
      );
    }

    try {
      return JSON.parse(text) as T;
    } catch {
      throw new GatewayError(`Paymob ${path} returned invalid JSON`);
    }
  }
}
