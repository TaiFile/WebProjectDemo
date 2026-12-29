import { beforeEach, expect, it, vi } from 'vitest';

const storage = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
});
const { api } = await import('./api');
const { clearSession, getToken, saveSession } = await import('./session');

const respond = (status: number, body: unknown) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));
const login = () => saveSession({ accessToken: 'abc', user: { id: '1', name: 'Ana', email: 'a@a' } });

beforeEach(clearSession);

it('envia o token só quando há sessão', async () => {
  respond(200, {});
  await api('/x');
  login();
  await api('/x');
  const sent = vi.mocked(fetch).mock.calls.map(([, init]) => (init?.headers as Headers).get('Authorization'));
  expect(sent).toEqual([null, 'Bearer abc']);
});

it('encerra a sessão quando o token é recusado', async () => {
  login();
  respond(401, { message: 'x' });
  await expect(api('/x')).rejects.toThrow('Sua sessão expirou');
  expect(getToken()).toBeUndefined();
  expect(storage.size).toBe(0);
});

it('mostra a mensagem de erro do cliente e esconde a do servidor', async () => {
  respond(400, { message: 'Estoque insuficiente' });
  await expect(api('/x')).rejects.toThrow('Estoque insuficiente');
  respond(400, { message: 'Erro de validação', errors: { email: 'Email inválido' } });
  await expect(api('/x')).rejects.toThrow('Email inválido');
  respond(500, { message: 'senha do banco' });
  await expect(api('/x')).rejects.toThrow('O servidor não conseguiu');
});
