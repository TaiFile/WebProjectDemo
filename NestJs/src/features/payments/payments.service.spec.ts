import { createHmac } from 'crypto';
import { UnauthorizedException } from '@nestjs/common';
import { MercadoPagoService } from '@infrastructure/payments/mercadopago.service';
import { PaymentsService } from './payments.service';

const sign = (manifest: string) =>
  `ts=1704908010,v1=${createHmac('sha256', 'token').update(manifest).digest('hex')}`;

const webhook = {
  type: 'payment',
  dataId: '123',
  requestId: 'req-1',
  signature: sign('id:123;request-id:req-1;ts:1704908010;'),
};

function setup(mpPayment: object) {
  const prisma = {
    payment: {
      findFirst: jest.fn().mockResolvedValue({ id: 'p1' }),
      update: jest.fn().mockResolvedValue({ status: 'x' }),
    },
  };
  const mercadoPago = new MercadoPagoService({ get: () => 'token' } as any);
  jest.spyOn(mercadoPago, 'getPayment').mockResolvedValue(mpPayment as any);
  return { prisma, service: new PaymentsService(prisma as any, mercadoPago) };
}

it('usa o status do MercadoPago, nunca o corpo do webhook', async () => {
  const { prisma, service } = setup({ id: 1, status: 'rejected', external_reference: 'ref' });
  await service.processWebhook(webhook);
  expect(prisma.payment.update.mock.calls[0][0].data.status).toBe('REJECTED');
});

it('ignora pagamento sem external_reference', async () => {
  const { prisma, service } = setup({ id: 1, status: 'approved' });
  await service.processWebhook(webhook);
  expect(prisma.payment.findFirst).not.toHaveBeenCalled();
});

it.each([
  ['approved', 'APPROVED'],
  ['in_process', 'PENDING'],
  ['cancelled', 'CANCELLED'],
  ['refunded', 'REFUNDED'],
  ['charged_back', 'REFUNDED'],
])('converte o status %s para %s', async (mpStatus, expected) => {
  const { prisma, service } = setup({ id: 1, status: mpStatus, external_reference: 'ref' });
  await service.processWebhook(webhook);
  expect(prisma.payment.update.mock.calls[0][0].data.status).toBe(expected);
});

it('propaga falha do MercadoPago para que a notificação seja reenviada', async () => {
  const prisma = { payment: { update: jest.fn() } };
  const mercadoPago = new MercadoPagoService({ get: () => 'token' } as any);
  jest.spyOn(mercadoPago, 'getPayment').mockRejectedValue(new Error('fora do ar'));
  const service = new PaymentsService(prisma as any, mercadoPago);

  await expect(service.processWebhook(webhook)).rejects.toThrow('fora do ar');
  expect(prisma.payment.update).not.toHaveBeenCalled();
});

it('aceita notificação assinada sem x-request-id', async () => {
  const { prisma, service } = setup({ id: 1, status: 'approved', external_reference: 'ref' });
  await service.processWebhook({
    ...webhook,
    requestId: undefined,
    signature: sign('id:123;ts:1704908010;'),
  });
  expect(prisma.payment.update).toHaveBeenCalled();
});

it.each([
  ['sem assinatura', { signature: undefined }],
  ['com assinatura malformada', { signature: 'abc' }],
  ['com assinatura de outro segredo', { signature: `ts=1704908010,v1=${'a'.repeat(64)}` }],
  ['com id diferente do assinado', { dataId: '999' }],
  [
    'sem id',
    { dataId: undefined, signature: sign('id:undefined;request-id:req-1;ts:1704908010;') },
  ],
])('recusa webhook %s', async (_, change) => {
  const { prisma, service } = setup({ id: 1, status: 'approved', external_reference: 'ref' });
  await expect(service.processWebhook({ ...webhook, ...change })).rejects.toThrow(
    UnauthorizedException,
  );
  expect(prisma.payment.update).not.toHaveBeenCalled();
});

it('recusa todo webhook quando o segredo não está configurado', async () => {
  const mercadoPago = new MercadoPagoService({ get: () => undefined } as any);
  await expect(mercadoPago.processWebhook(webhook)).rejects.toThrow(UnauthorizedException);
});
