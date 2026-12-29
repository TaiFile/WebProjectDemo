import { createHmac, timingSafeEqual } from 'crypto';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';

export interface CreatePreferenceDto {
  title: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  externalReference?: string;
  payerEmail?: string;
}

export interface PreferenceResponse {
  id: string;
  initPoint: string;
  sandboxInitPoint: string;
}

export interface WebhookNotification {
  type: string;
  dataId: string;
  requestId?: string;
  signature?: string;
}

@Injectable()
export class MercadoPagoService {
  private readonly logger = new Logger(MercadoPagoService.name);
  private client: MercadoPagoConfig;
  private preferenceClient: Preference;
  private paymentClient: Payment;

  constructor(private configService: ConfigService) {
    const accessToken = this.configService.get<string>('MERCADOPAGO_ACCESS_TOKEN');

    if (!accessToken) {
      this.logger.warn('⚠️  MercadoPago access token not configured');
      return;
    }

    this.client = new MercadoPagoConfig({
      accessToken: accessToken,
      options: {
        timeout: 5000,
      },
    });

    this.preferenceClient = new Preference(this.client);
    this.paymentClient = new Payment(this.client);

    this.logger.log('✅ MercadoPago configured successfully');
  }

  async createPreference(data: CreatePreferenceDto): Promise<PreferenceResponse> {
    if (!this.preferenceClient) {
      throw new Error('MercadoPago not configured - missing access token');
    }

    try {
      const preferenceData = {
        body: {
          items: [
            {
              id: data.externalReference || '1',
              title: data.title,
              description: data.description,
              quantity: data.quantity,
              unit_price: data.unitPrice,
              currency_id: 'BRL',
            },
          ],
          external_reference: data.externalReference,
          payer: data.payerEmail
            ? {
                email: data.payerEmail,
              }
            : undefined,
          back_urls: {
            success: `${this.configService.get('APP_URL', 'http://localhost:3000')}/api/payments/success`,
            failure: `${this.configService.get('APP_URL', 'http://localhost:3000')}/api/payments/failure`,
            pending: `${this.configService.get('APP_URL', 'http://localhost:3000')}/api/payments/pending`,
          },
          notification_url: `${this.configService.get('APP_URL', 'http://localhost:3000')}/webhooks/mercadopago`,
        },
      };

      const response = await this.preferenceClient.create(preferenceData);

      this.logger.log(`Preference created: ${response.id}`);

      return {
        id: response.id,
        initPoint: response.init_point,
        sandboxInitPoint: response.sandbox_init_point,
      };
    } catch (error) {
      this.logger.error('Failed to create preference', error);
      throw new Error('Failed to create payment preference');
    }
  }

  async getPayment(paymentId: string) {
    if (!this.paymentClient) {
      throw new Error('MercadoPago not configured - missing access token');
    }

    try {
      const response = await this.paymentClient.get({ id: paymentId });
      return response;
    } catch (error) {
      this.logger.error(`Failed to get payment: ${paymentId}`, error);
      throw new Error('Failed to get payment information');
    }
  }

  // Mesmo formato do WebhookSignatureValidator do SDK Java; o SDK do Node instalado não tem um.
  private assertValidSignature({ dataId, requestId, signature }: WebhookNotification) {
    const secret = this.configService.get<string>('MERCADOPAGO_WEBHOOK_SECRET');
    if (!secret) {
      this.logger.error('MERCADOPAGO_WEBHOOK_SECRET not configured - webhook rejected');
      throw new UnauthorizedException('Assinatura inválida');
    }

    const parts = Object.fromEntries(
      (signature ?? '').split(',').map((part) => part.split('=').map((text) => text.trim())),
    );
    const requestPart = requestId ? `request-id:${requestId};` : '';
    const expected = createHmac('sha256', secret)
      .update(`id:${dataId};${requestPart}ts:${parts.ts};`)
      .digest();
    const received = Buffer.from(parts.v1 ?? '', 'hex');

    if (
      typeof dataId !== 'string' ||
      !dataId ||
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      throw new UnauthorizedException('Assinatura inválida');
    }
  }

  async processWebhook(notification: WebhookNotification) {
    this.assertValidSignature(notification);

    try {
      this.logger.log(`Processing webhook: ${notification.type} ${notification.dataId}`);

      if (notification.type === 'payment') {
        const paymentId = notification.dataId;

        const payment = await this.getPayment(paymentId);

        this.logger.log(`Payment webhook processed: ${paymentId} - Status: ${payment.status}`);

        return {
          paymentId: payment.id,
          status: payment.status,
          statusDetail: payment.status_detail,
          transactionAmount: payment.transaction_amount,
          externalReference: payment.external_reference,
          paymentMethodId: payment.payment_method_id,
          paymentTypeId: payment.payment_type_id,
          dateApproved: payment.date_approved,
          metadata: payment.metadata,
        };
      }

      return null;
    } catch (error) {
      this.logger.error('Failed to process webhook', error);
      throw error;
    }
  }
}
