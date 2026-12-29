import { screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { mockApi, openApp, signIn } from '../../test/app';

beforeEach(signIn);

const payment = (id: string, status: string, quantity = 1) => ({
  id,
  title: `Produto ${id}`,
  quantity,
  totalAmount: 50,
  status,
  createdAt: '2026-12-29T10:00:00',
});

it('mostra a situação de cada compra', async () => {
  mockApi({
    'GET /payments/user/history': [payment('1', 'APPROVED', 2), payment('2', 'PENDING'), payment('3', 'NOVO')],
  });
  openApp('/compras');
  const rows = (await screen.findAllByRole('listitem')).map((row) => row.textContent);
  expect(rows[0]).toContain('2 unidades, 29 de dezembro de 2026');
  expect(rows[0]).toContain('Pago');
  expect(rows[1]).toContain('1 unidade,');
  expect(rows[1]).toContain('Aguardando pagamento');
  expect(rows[2]).toContain('NOVO');
});

it('leva à loja quem ainda não comprou', async () => {
  mockApi({ 'GET /payments/user/history': [] });
  openApp('/compras');
  expect((await screen.findByRole('link', { name: 'Ver a loja' })).getAttribute('href')).toBe('/loja');
});
