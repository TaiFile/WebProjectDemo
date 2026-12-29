import { screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { Failure, mockApi, openApp, pageOf, product, signIn } from '../../test/app';

beforeEach(signIn);

it('cadastra e atualiza a lista', async () => {
  const list = vi.fn().mockReturnValueOnce(pageOf([])).mockReturnValue(pageOf([product()]));
  const { sent } = mockApi({ 'GET /users/me/products': list, 'POST /products': product() });
  const { user } = openApp('/vender');

  await user.click(await screen.findByRole('button', { name: 'Cadastrar produto' }));
  await user.type(screen.getByLabelText('Nome'), ' Lâmina 14 ');
  await user.type(screen.getByLabelText(/Descrição/), 'Fino.');
  await user.type(screen.getByLabelText('Preço (R$)'), '99.90');
  await user.clear(screen.getByLabelText('Estoque'));
  await user.type(screen.getByLabelText('Estoque'), '3');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));

  expect(await screen.findByText('Lâmina 14')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Salvar' })).toBeNull();
  expect(sent('POST /products')[0]!.body).toEqual({
    name: 'Lâmina 14',
    description: 'Fino.',
    price: 99.9,
    stock: 3,
  });
});

it('mantém o que foi digitado quando a API recusa', async () => {
  mockApi({
    'GET /users/me/products': pageOf([product()]),
    'PATCH /products/p1': new Failure(400, 'Preço deve ser positivo'),
  });
  const { user } = openApp('/vender');
  await user.click(await screen.findByRole('button', { name: 'Editar Lâmina 14' }));
  const name = screen.getByLabelText<HTMLInputElement>('Nome');
  await user.type(name, ' Pro');
  await user.click(screen.getByRole('button', { name: 'Salvar' }));

  expect((await screen.findByRole('alert')).textContent).toContain('Preço deve ser positivo');
  expect(name.value).toBe('Lâmina 14 Pro');
});

it('só exclui depois de confirmar', async () => {
  const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
  vi.stubGlobal('confirm', confirm);
  const list = vi.fn().mockReturnValueOnce(pageOf([product()])).mockReturnValue(pageOf([]));
  const { sent } = mockApi({ 'GET /users/me/products': list, 'DELETE /products/p1': undefined });
  const { user } = openApp('/vender');
  const remove = await screen.findByRole('button', { name: 'Excluir Lâmina 14' });

  await user.click(remove);
  expect(sent('DELETE /products/p1')).toHaveLength(0);
  await user.click(remove);

  expect(await screen.findByText('Você ainda não tem produtos à venda.')).toBeTruthy();
  expect(sent('DELETE /products/p1')).toHaveLength(1);
});
