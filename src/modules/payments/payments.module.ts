import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { BookingsModule } from '../bookings/bookings.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PAYMENT_GATEWAY } from './gateway/payment-gateway.interface';
import { PaymobGateway } from './gateway/paymob.gateway';
import { PAYMENT_REFUND_QUEUE } from './helpers/payments.constants';
import { PaymentRefundProcessor } from './payments-refund.processor';
import { PaymentRefundProducer } from './payments-refund.producer';
import { PaymobWebhookController } from './payments.controller';
import { PaymentsRepository } from './payments.repository';
import { PaymentsResolver } from './payments.resolver';
import { PaymentsService } from './payments.service';
import { PaymentsCheckoutService } from './services/payments-checkout.service';
import { PaymentsRefundService } from './services/payments-refund.service';
import { PaymentsWebhookService } from './services/payments-webhook.service';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    BookingsModule,
    NotificationsModule,
    BullModule.registerQueue({ name: PAYMENT_REFUND_QUEUE }),
  ],
  controllers: [PaymobWebhookController],
  providers: [
    PaymentsResolver,
    PaymentsService,
    PaymentsRepository,
    PaymentsCheckoutService,
    PaymentsWebhookService,
    PaymentsRefundService,
    PaymentRefundProducer,
    PaymentRefundProcessor,
    { provide: PAYMENT_GATEWAY, useClass: PaymobGateway },
  ],
  exports: [PaymentsService],
})
export class PaymentsModule {}
