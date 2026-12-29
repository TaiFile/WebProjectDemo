import { type FormEvent, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useSearchParams } from 'react-router';
import { api } from '../../shared/api';
import { saveSession, type Session, useSession } from '../../shared/session';
import { Field, Problem, useTitle } from '../../shared/ui';

export function RequireSession() {
  const session = useSession();
  const location = useLocation();
  if (!session) return <Navigate to="/entrar" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

function useSubmit(action: (form: FormData) => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error>();
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await action(new FormData(event.currentTarget));
    } catch (cause) {
      setError(cause as Error);
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, onSubmit };
}

export function LoginPage() {
  useTitle('Entrar');
  const session = useSession();
  const { state } = useLocation();
  const { busy, error, onSubmit } = useSubmit(async (form) =>
    saveSession(
      await api<Session>('/auth/login', {
        method: 'POST',
        body: { email: form.get('email'), password: form.get('password') },
      }),
    ),
  );
  if (session) return <Navigate to={state?.from ?? '/'} replace />;

  return (
    <form className="form form-auth" onSubmit={onSubmit}>
      <h1>Entre na sua conta</h1>
      <Field label="Email">
        <input name="email" type="email" autoComplete="email" required autoFocus />
      </Field>
      <Field label="Senha">
        <input name="password" type="password" autoComplete="current-password" required />
      </Field>
      {error && <Problem error={error} />}
      <button className="pill pill-block" disabled={busy}>
        {busy ? 'Entrando…' : 'Entrar'}
      </button>
      <p>
        Ainda não tem conta?{' '}
        <Link className="link" to="/criar-conta">
          Criar conta
        </Link>
      </p>
    </form>
  );
}

export function RegisterPage() {
  useTitle('Criar conta');
  const [email, setEmail] = useState('');
  const { busy, error, onSubmit } = useSubmit(async (form) => {
    await api('/auth/register', {
      method: 'POST',
      body: { name: form.get('name'), email: form.get('email'), password: form.get('password') },
    });
    setEmail(String(form.get('email')));
  });

  if (email) {
    return (
      <div className="notice" role="status">
        <h1>Confirme seu email</h1>
        <p>Enviamos um link para {email}. Ele vale por 24 horas.</p>
        <Link className="link" to="/entrar">
          Já confirmei, quero entrar
        </Link>
      </div>
    );
  }

  return (
    <form className="form form-auth" onSubmit={onSubmit}>
      <h1>Crie sua conta</h1>
      <Field label="Nome">
        <input name="name" autoComplete="name" required minLength={2} maxLength={100} autoFocus />
      </Field>
      <Field label="Email">
        <input name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Senha" hint="Pelo menos 6 caracteres.">
        <input name="password" type="password" autoComplete="new-password" required minLength={6} />
      </Field>
      {error && <Problem error={error} />}
      <button className="pill pill-block" disabled={busy}>
        {busy ? 'Criando…' : 'Criar conta'}
      </button>
      <p>
        Já tem conta?{' '}
        <Link className="link" to="/entrar">
          Entrar
        </Link>
      </p>
    </form>
  );
}

// Confirma no clique, não ao abrir: antivírus e prévias de email abrem o link sozinhos.
export function ConfirmEmailPage() {
  useTitle('Confirmar email');
  const [params] = useSearchParams();
  const [done, setDone] = useState(false);
  const { busy, error, onSubmit } = useSubmit(async () => {
    await api(`/auth/confirm-email?token=${encodeURIComponent(params.get('token') ?? '')}`);
    setDone(true);
  });

  if (done) {
    return (
      <div className="notice" role="status">
        <svg className="check" viewBox="0 0 52 52" width="72" height="72" aria-hidden="true">
          <circle cx="26" cy="26" r="24" pathLength="1" />
          <path d="M15 27l8 8 15-17" pathLength="1" />
        </svg>
        <h1>Email confirmado</h1>
        <Link className="pill" to="/entrar">
          Entrar
        </Link>
      </div>
    );
  }
  return (
    <form className="form form-auth" onSubmit={onSubmit}>
      <h1>Confirme seu email</h1>
      {error && <Problem error={error} />}
      <button className="pill pill-block" disabled={busy}>
        {busy ? 'Confirmando…' : 'Confirmar email'}
      </button>
    </form>
  );
}
