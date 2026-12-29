import { screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Failure, mockApi, openApp, pageOf, product } from '../../test/app';

it('leva os filtros da URL para a API', async () => {
  const { calls } = mockApi({ 'GET /products': pageOf([product()]) });
  openApp('/loja?busca=aura&min=2000&max=5000&ordem=PRICE_ASC&pagina=2');

  await screen.findByRole('heading', { name: 'Lâmina 14' });
  expect(Object.fromEntries(calls[0]!.query)).toEqual({
    page: '2',
    limit: '12',
    sort: 'PRICE_ASC',
    search: 'aura',
    minPrice: '2000',
    maxPrice: '5000',
  });
});

it('volta à primeira página ao mudar a busca, a faixa de preço ou a ordem', async () => {
  mockApi({ 'GET /products': pageOf([product()], { total: 60 }) });
  const { user, url } = openApp('/loja?pagina=3');
  await screen.findByText('Página 3 de 5');

  await user.click(screen.getByRole('button', { name: 'Até R$ 2.000' }));
  expect(url()).toBe('/loja?max=2000');
  expect(screen.getByRole('button', { name: 'Até R$ 2.000' }).getAttribute('aria-pressed')).toBe('true');

  await user.click(await screen.findByRole('button', { name: 'Próxima' }));
  expect(url()).toBe('/loja?max=2000&pagina=2');
  await user.selectOptions(screen.getByLabelText('Ordenar por'), 'Menor preço');
  expect(url()).toBe('/loja?max=2000&ordem=PRICE_ASC');

  await user.click(await screen.findByRole('button', { name: 'Próxima' }));
  await user.type(screen.getByRole('searchbox'), '  aura {Enter}');
  expect(url()).toBe('/loja?max=2000&ordem=PRICE_ASC&busca=aura');
});

it('desativa a navegação nas pontas', async () => {
  mockApi({ 'GET /products': pageOf([product()], { total: 13 }) });
  const { user } = openApp('/loja');
  const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

  await screen.findByText('Página 1 de 2');
  expect([button('Anterior').disabled, button('Próxima').disabled]).toEqual([true, false]);
  await user.click(button('Próxima'));
  expect([button('Anterior').disabled, button('Próxima').disabled]).toEqual([false, true]);
});

it('oferece limpar os filtros quando nada é encontrado', async () => {
  mockApi({ 'GET /products': pageOf([]) });
  const { user, url } = openApp('/loja?busca=zzz');
  await user.click(await screen.findByRole('button', { name: 'Limpar filtros' }));
  expect(url()).toBe('/loja');
});

it('mostra a falha, sem confundir com lista vazia, e tenta de novo', async () => {
  const list = vi.fn().mockReturnValueOnce(new Failure(500)).mockReturnValue(pageOf([product()]));
  mockApi({ 'GET /products': list });
  const { user } = openApp('/loja');

  expect((await screen.findByRole('alert')).textContent).toContain('O servidor não conseguiu');
  expect(screen.queryByText('Nenhum produto encontrado')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));

  expect(await screen.findByRole('heading', { name: 'Lâmina 14' })).toBeTruthy();
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
});
