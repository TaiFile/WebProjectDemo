import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { PaymentsService } from './payments.service';
import { WebhooksController } from './webhooks.controller';

let app: INestApplication;
const service = { processWebhook: jest.fn() };

beforeAll(async () => {
  const module = await Test.createTestingModule({
    controllers: [WebhooksController],
    providers: [{ provide: PaymentsService, useValue: service }],
  }).compile();
  app = module.createNestApplication();
  await app.init();
});

afterAll(() => app.close());

it('usa o id assinado da URL, não o do corpo', async () => {
  await request(app.getHttpServer())
    .post('/webhooks/mercadopago?data.id=123&type=payment')
    .set('x-signature', 'ts=1,v1=a')
    .set('x-request-id', 'req-1')
    .send({ type: 'payment', data: { id: '999' } })
    .expect(200);
  expect(service.processWebhook).toHaveBeenCalledWith({
    type: 'payment',
    dataId: '123',
    requestId: 'req-1',
    signature: 'ts=1,v1=a',
  });
});
