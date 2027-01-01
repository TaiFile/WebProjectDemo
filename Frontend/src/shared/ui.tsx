import { type ReactNode, useEffect } from 'react';

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} - Vetor` : 'Vetor';
  }, [title]);
}

export function Problem({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <div className="notice" role="alert">
      <p>{error.message}</p>
      {onRetry && (
        <button className="link" onClick={onRetry}>
          Tentar de novo
        </button>
      )}
    </div>
  );
}

export function Loading() {
  return (
    <p className="notice loading" role="status">
      Carregando…
    </p>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
