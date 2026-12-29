import { clearSession, getToken } from './session';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const { method = 'GET', body } = options;
  const token = getToken();
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (body !== undefined && !(body instanceof FormData)) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.');
  }

  if (response.ok) {
    const text = await response.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }

  if (response.status === 401 && token) {
    clearSession();
    throw new ApiError(401, 'Sua sessão expirou. Entre de novo para continuar.');
  }
  throw new ApiError(response.status, await errorMessage(response));
}

async function errorMessage(response: Response): Promise<string> {
  const fallback = 'O servidor não conseguiu concluir o pedido. Tente de novo em instantes.';
  if (response.status >= 500) return fallback;
  const data = await response.json().catch(() => null);
  const fields = data?.errors && typeof data.errors === 'object' ? Object.values(data.errors) : [];
  return fields.length ? fields.join('. ') : (data?.message ?? fallback);
}
