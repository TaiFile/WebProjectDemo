import { expect, it, vi } from 'vitest';
import { api } from './api';
import { getToken, saveSession } from './session';

const respond = (status: number, body: unknown) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json(body, { status })),
  );
const login = () => saveSession({ accessToken: 'abc', user: { id: '1', name: 'Ana', email: 'a@a' } });

it('envia o token só quando há sessão', async () => {
  respond(200, {});
  await api('/x');
  login();
  await api('/x');
  const sent = vi
    .mocked(fetch)
    .mock.calls.map(([, init]) => (init?.headers as Headers).get('Authorization'));
  expect(sent).toEqual([null, 'Bearer abc']);
});

it('encerra a sessão quando o token é recusado', async () => {
  login();
  respond(401, { message: 'x' });
  await expect(api('/x')).rejects.toThrow('Sua sessão expirou');
  expect(getToken()).toBeUndefined();
  expect(localStorage).toHaveLength(0);
});

it('mostra a mensagem de erro do cliente e esconde a do servidor', async () => {
  respond(400, { message: 'Estoque insuficiente' });
  await expect(api('/x')).rejects.toThrow('Estoque insuficiente');
  respond(400, { message: 'Erro de validação', errors: { email: 'Email inválido' } });
  await expect(api('/x')).rejects.toThrow('Email inválido');
  respond(500, { message: 'senha do banco' });
  await expect(api('/x')).rejects.toThrow('O servidor não conseguiu');
});

it('explica a falha de conexão', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  await expect(api('/x')).rejects.toThrow('Confira sua conexão');
});

it('aceita resposta sem corpo e deixa o navegador definir o tipo do upload', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 204 })),
  );
  await expect(api('/x', { method: 'PUT', body: new FormData() })).resolves.toBeUndefined();
  const headers = vi.mocked(fetch).mock.calls[0]?.[1]?.headers as Headers;
  expect(headers.has('Content-Type')).toBe(false);
});
