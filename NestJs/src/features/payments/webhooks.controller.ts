import { Controller, Post, Body, Headers, HttpCode, Query } from '@nestjs/common';
import { PaymentsService } from './payments.service';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('mercadopago')
  @HttpCode(200)
  async handleMercadoPagoWebhook(
    @Body() webhookData: any,
    // a assinatura cobre o id da URL, não o do corpo
    @Query('data.id') dataId: string,
    @Headers('x-signature') signature?: string,
    @Headers('x-request-id') requestId?: string,
  ) {
    await this.paymentsService.processWebhook({
      type: webhookData?.type,
      dataId,
      requestId,
      signature,
    });
    return { success: true };
  }
}
