import { useSyncExternalStore } from 'react';

export interface Session {
  accessToken: string;
  user: { id: string; name: string; email: string };
}

// shortcut: o token no localStorage pode ser lido por um script injetado; troque por cookie HttpOnly
// quando o backend passar a emitir um.
const KEY = 'sessao';
const listeners = new Set<() => void>();
let session: Session | null = read();

function read(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

function change(next: Session | null) {
  session = next;
  listeners.forEach((listener) => listener());
}

export const getToken = () => session?.accessToken;

export function saveSession(next: Session) {
  localStorage.setItem(KEY, JSON.stringify(next));
  change(next);
}

export function clearSession() {
  localStorage.removeItem(KEY);
  change(null);
}

export function useSession() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => session,
  );
}
