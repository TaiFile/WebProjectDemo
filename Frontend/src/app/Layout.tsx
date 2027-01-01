import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { clearSession, useSession } from '../shared/session';

export function Layout() {
  const session = useSession();
  return (
    <>
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="nav">
        <nav aria-label="Principal">
          <Link to="/" aria-label="Vetor, início">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M2.5 3 8 13.5 13.5 3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
            </svg>
          </Link>
          <NavLink to="/loja">Loja</NavLink>
          <NavLink to="/vender">Vender</NavLink>
          <NavLink to="/compras">Compras</NavLink>
          {session ? <button onClick={clearSession}>Sair</button> : <NavLink to="/entrar">Entrar</NavLink>}
        </nav>
      </header>
      <main id="conteudo" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="footer">
        <div>
          <p>
            Vetor é uma loja fictícia, feita como projeto de estudo e inspirada no design da Apple. Não tem relação com
            a Apple Inc., e os produtos não existem.
          </p>
        </div>
      </footer>
      <ScrollRestoration />
    </>
  );
}
