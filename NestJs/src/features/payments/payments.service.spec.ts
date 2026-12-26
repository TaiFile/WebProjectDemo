import { MercadoPagoService } from '@infrastructure/payments/mercadopago.service';
import { PaymentsService } from './payments.service';

const webhook = { type: 'payment', data: { id: 'fake-1' }, external_reference: 'ref' };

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
