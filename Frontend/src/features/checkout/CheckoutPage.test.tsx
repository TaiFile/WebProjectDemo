import { screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { Failure, mockApi, openApp, product, signIn } from '../../test/app';

beforeEach(signIn);

it.each([
  ['2', 2, '200,00'],
  ['99', 3, '300,00'],
  ['-1', 1, '100,00'],
  ['abc', 1, '100,00'],
])('com quantidade=%s na URL, compra %i', async (wanted, quantity, total) => {
  const { sent } = mockApi({
    'GET /products/p1': product(),
    'POST /payments/checkout': new Failure(400, 'Estoque insuficiente'),
  });
  const { user } = openApp(`/comprar/p1?quantidade=${wanted}`);

  const pay = await screen.findByRole<HTMLButtonElement>('button', { name: 'Pagar com MercadoPago' });
  expect(screen.getByText('Total').nextElementSibling?.textContent).toContain(total);
  await user.click(pay);

  expect((await screen.findByRole('alert')).textContent).toContain('Estoque insuficiente');
  expect(pay.disabled).toBe(false);
  expect(sent('POST /payments/checkout')[0]!.body).toEqual({ productId: 'p1', quantity });
});

it('não deixa pagar produto esgotado', async () => {
  mockApi({ 'GET /products/p1': product({ stock: 0 }) });
  openApp('/comprar/p1');
  expect(await screen.findByText('Este produto esgotou.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Pagar/ })).toBeNull();
});
