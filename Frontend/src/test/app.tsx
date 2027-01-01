import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { vi } from 'vitest';
import { routes } from '../app/routes';
import type { Product, ProductPage } from '../features/products/products';
import { saveSession } from '../shared/session';

interface Call {
  method: string;
  path: string;
  query: URLSearchParams;
  body: unknown;
}
type Reply = unknown | ((call: Call) => unknown);

export class Failure {
  constructor(
    readonly status: number,
    readonly message = 'erro',
  ) {}
}

/** Simula a API por "MÉTODO /caminho". Rota não declarada derruba o teste. */
export function mockApi(replies: Record<string, Reply>) {
  const calls: Call[] = [];
  const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    const { pathname, searchParams } = new URL(url, 'http://localhost');
    const call: Call = {
      method: init.method ?? 'GET',
      path: pathname.replace(/^\/api/, ''),
      query: searchParams,
      body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body,
    };
    calls.push(call);
    const key = `${call.method} ${call.path}`;
    if (!(key in replies)) throw new Error(`Rota não simulada: ${key}`);
    const reply = replies[key];
    const result = await (typeof reply === 'function' ? reply(call) : reply);
    return result instanceof Failure
      ? Response.json({ message: result.message }, { status: result.status })
      : new Response(result === undefined ? null : JSON.stringify(result));
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, sent: (key: string) => calls.filter((call) => `${call.method} ${call.path}` === key) };
}

export function openApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return {
    user: userEvent.setup(),
    url: () => router.state.location.pathname + router.state.location.search,
  };
}

export const signIn = () =>
  saveSession({ accessToken: 'token', user: { id: 'u1', name: 'Ana', email: 'ana@example.com' } });

export const product = (changes: Partial<Product> = {}): Product => ({
  id: 'p1',
  name: 'Lâmina 14',
  description: 'Fino no perfil. Tela de 14 polegadas, 16 GB de memória e 512 GB.',
  price: 100,
  stock: 3,
  imageUrl: '/foto.svg',
  ...changes,
});

export const pageOf = (products: Product[], changes: Partial<ProductPage> = {}): ProductPage => ({
  products,
  total: products.length,
  page: 1,
  limit: 12,
  ...changes,
});
