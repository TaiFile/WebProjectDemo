import { screen, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import { getToken } from '../../shared/session';
import { Failure, mockApi, openApp, product, signIn } from '../../test/app';

const session = { accessToken: 'token', user: { id: 'u1', name: 'Ana', email: 'ana@example.com' } };

it.each(['/comprar/p1', '/compras', '/vender'])('pede login em %s sem chamar a API', async (path) => {
  const { calls } = mockApi({});
  const { url } = openApp(path);
  expect(await screen.findByRole('heading', { name: 'Entre na sua conta' })).toBeTruthy();
  expect(url()).toBe('/entrar');
  expect(calls).toHaveLength(0);
});

it('volta para onde a pessoa estava depois do login', async () => {
  const { sent } = mockApi({ 'POST /auth/login': session, 'GET /products/p1': product() });
  const { user, url } = openApp('/comprar/p1?quantidade=2');
  await user.type(await screen.findByLabelText('Email'), 'ana@example.com');
  await user.type(screen.getByLabelText('Senha'), 'segredo{Enter}');

  expect(await screen.findByRole('heading', { name: 'Confira seu pedido' })).toBeTruthy();
  expect(url()).toBe('/comprar/p1?quantidade=2');
  expect(sent('POST /auth/login')[0]!.body).toEqual({ email: 'ana@example.com', password: 'segredo' });
});

it('mostra o motivo quando o login é recusado', async () => {
  mockApi({ 'POST /auth/login': new Failure(400, 'Email ou senha inválidos') });
  const { user } = openApp('/entrar');
  await user.type(await screen.findByLabelText('Email'), 'ana@example.com');
  await user.type(screen.getByLabelText('Senha'), 'errada{Enter}');
  expect((await screen.findByRole('alert')).textContent).toContain('Email ou senha inválidos');
  expect(getToken()).toBeUndefined();
});

it('pede login de novo quando a sessão expira', async () => {
  signIn();
  mockApi({ 'GET /payments/user/history': new Failure(401) });
  const { url } = openApp('/compras');
  await waitFor(() => expect(url()).toBe('/entrar'));
});

it('sai da área restrita ao encerrar a sessão', async () => {
  signIn();
  mockApi({ 'GET /payments/user/history': [] });
  const { user, url } = openApp('/compras');
  await user.click(await screen.findByRole('button', { name: 'Sair' }));
  await waitFor(() => expect(url()).toBe('/entrar'));
  expect(localStorage).toHaveLength(0);
});

it('orienta a confirmar o email depois do cadastro', async () => {
  const { sent } = mockApi({ 'POST /auth/register': { message: 'ok' } });
  const { user } = openApp('/criar-conta');
  await user.type(await screen.findByLabelText('Nome'), 'Ana');
  await user.type(screen.getByLabelText('Email'), 'ana@example.com');
  await user.type(screen.getByLabelText(/Senha/), 'segredo{Enter}');
  expect(await screen.findByText(/Enviamos um link para ana@example.com/)).toBeTruthy();
  expect(sent('POST /auth/register')[0]!.body).toEqual({
    name: 'Ana',
    email: 'ana@example.com',
    password: 'segredo',
  });
});

it('só confirma o email quando a pessoa clica', async () => {
  const { calls } = mockApi({ 'GET /auth/confirm-email': { message: 'ok' } });
  const { user } = openApp('/auth/confirm-email?token=a%2Bb');
  const button = await screen.findByRole('button', { name: 'Confirmar email' });
  expect(calls).toHaveLength(0);

  await user.click(button);
  expect(await screen.findByRole('heading', { name: 'Email confirmado' })).toBeTruthy();
  expect(calls[0]!.query.get('token')).toBe('a+b');
});
