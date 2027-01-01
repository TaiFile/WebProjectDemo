import { afterEach, beforeEach, vi } from 'vitest';
import { clearSession } from '../shared/session';

beforeEach(() => {
  window.scrollTo = vi.fn();
});

afterEach(() => {
  clearSession();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
