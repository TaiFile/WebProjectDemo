import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Failure, mockApi, openApp, product } from '../../test/app';

it('limita a quantidade ao estoque e a leva para a compra', async () => {
  mockApi({ 'GET /products/p1': product({ stock: 2 }) });
  const { user } = openApp('/produto/p1');
  const more = await screen.findByRole<HTMLButtonElement>('button', { name: 'Aumentar' });
  const less = screen.getByRole<HTMLButtonElement>('button', { name: 'Diminuir' });

  expect(less.disabled).toBe(true);
  await user.click(more);
  expect(more.disabled).toBe(true);
  for (const link of screen.getAllByRole('link', { name: 'Comprar' })) {
    expect(link.getAttribute('href')).toBe('/comprar/p1?quantidade=2');
  }
});

it('não vende produto esgotado', async () => {
  mockApi({ 'GET /products/p1': product({ stock: 0 }) });
  openApp('/produto/p1');
  expect(await screen.findByText('Esgotado no momento.')).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Comprar' })).toBeNull();
});

it('explica quando o produto não existe', async () => {
  mockApi({ 'GET /products/p1': new Failure(404, 'Produto não encontrado') });
  openApp('/produto/p1');
  expect((await screen.findByRole('alert')).textContent).toContain('Produto não encontrado');
});
