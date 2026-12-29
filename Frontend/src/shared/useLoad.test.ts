import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useLoad } from './useLoad';

it('ignora a resposta atrasada da chave anterior', async () => {
  const pending: Record<string, (value: string) => void> = {};
  const load = (key: string) => new Promise<string>((resolve) => (pending[key] = resolve));
  const { result, rerender } = renderHook(({ key }) => useLoad(() => load(key), key), {
    initialProps: { key: 'antiga' },
  });

  rerender({ key: 'nova' });
  await act(async () => pending.nova?.('resultado novo'));
  await act(async () => pending.antiga?.('resultado antigo'));

  expect(result.current.data).toBe('resultado novo');
});

it('busca de novo depois de uma falha', async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error('caiu')).mockResolvedValue('ok');
  const { result } = renderHook(() => useLoad(load, 'x'));
  await waitFor(() => expect(result.current.error?.message).toBe('caiu'));

  act(() => result.current.reload());

  await waitFor(() => expect(result.current).toMatchObject({ data: 'ok', loading: false }));
  expect(result.current.error).toBeUndefined();
});
