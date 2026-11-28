import { Controller, HttpCode, Post, Req } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request } from 'express';
import { PaymentsWebhookService } from './services/payments-webhook.service';

@Controller('payments/paymob')
@SkipThrottle()
export class PaymobWebhookController {
  constructor(private readonly webhook: PaymentsWebhookService) {}

  @Post('webhook')
  @HttpCode(200)
  async handle(@Req() req: Request): Promise<{ received: true }> {
    await this.webhook.handle(req.body, req.query.hmac);

    return { received: true };
  }
}
