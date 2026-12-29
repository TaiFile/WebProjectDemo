import { screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { mockApi, openApp, pageOf, product } from '../../test/app';

it('mostra os produtos e só oferece a compra do que tem estoque', async () => {
  mockApi({ 'GET /products': pageOf([product(), product({ id: 'p2', name: 'Eco', stock: 0 })]) });
  openApp('/');

  const available = (await screen.findByRole('heading', { name: 'Lâmina 14' })).closest('section')!;
  const soldOut = screen.getByRole('heading', { name: 'Eco' }).closest('section')!;
  expect(within(available).getByText('Fino no perfil.')).toBeTruthy();
  expect(within(available).getByRole('link', { name: 'Comprar Lâmina 14' })).toBeTruthy();
  expect(within(soldOut).queryByRole('link', { name: /Comprar/ })).toBeNull();
});

it('convida a cadastrar quando a vitrine está vazia', async () => {
  mockApi({ 'GET /products': pageOf([]) });
  openApp('/');
  expect(await screen.findByRole('link', { name: 'Cadastrar produto' })).toBeTruthy();
});

it('avisa quando a página não existe', async () => {
  openApp('/nao-existe');
  expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeTruthy();
});
