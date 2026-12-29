import { useEffect, useState } from 'react';

export function useLoad<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<{ data?: T; error?: Error; loading: boolean }>({ loading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState((previous) => ({ data: previous.data, loading: true }));
    load().then(
      (data) => current && setState({ data, loading: false }),
      (error: Error) => current && setState({ error, loading: false }),
    );
    return () => {
      current = false;
    };
    // `load` muda a cada renderização: incluí-la aqui causaria buscas sem fim
  }, [key, attempt]);

  return { ...state, reload: () => setAttempt((n) => n + 1) };
}
