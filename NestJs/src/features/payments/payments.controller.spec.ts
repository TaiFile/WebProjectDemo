import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

let app: INestApplication;
const service = { createPreference: jest.fn().mockResolvedValue({}) };

beforeAll(async () => {
  const module = await Test.createTestingModule({
    controllers: [PaymentsController],
    providers: [{ provide: PaymentsService, useValue: service }],
  })
    .overrideGuard(JwtAuthGuard)
    .useValue({
      canActivate: (context: any) => {
        context.switchToHttp().getRequest().user = { sub: 'u1' };
        return true;
      },
    })
    .compile();
  app = module.createNestApplication();
  await app.init();
});

afterAll(() => app.close());
beforeEach(() => jest.clearAllMocks());

it.each([
  ['sem campos', {}],
  ['com preço negativo', { title: 'Curso', unitPrice: -1 }],
  ['com quantidade zero', { title: 'Curso', unitPrice: 10, quantity: 0 }],
])('recusa preferência %s', async (_, body) => {
  await request(app.getHttpServer()).post('/payments/create-preference').send(body).expect(400);
  expect(service.createPreference).not.toHaveBeenCalled();
});

it('usa quantidade 1 por padrão', async () => {
  await request(app.getHttpServer())
    .post('/payments/create-preference')
    .send({ title: 'Curso', unitPrice: 10 })
    .expect(201);
  expect(service.createPreference).toHaveBeenCalledWith('u1', {
    title: 'Curso',
    unitPrice: 10,
    quantity: 1,
  });
});

it.each(['success', 'failure', 'pending'])('escapa HTML na página %s', async (page) => {
  const script = '<script>alert(1)</script>';
  const { text } = await request(app.getHttpServer())
    .get(`/payments/${page}`)
    .query({ payment_id: script, status: script, payment_type: script, external_reference: script })
    .expect(200);
  expect(text).not.toContain('<script>');
  expect(text).toContain('&#60;script&#62;');
});
