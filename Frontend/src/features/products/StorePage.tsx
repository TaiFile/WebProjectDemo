import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { money } from '../../shared/format';
import { Loading, Problem, useTitle } from '../../shared/ui';
import { useLoad } from '../../shared/useLoad';
import { ProductImage } from './ProductImage';
import { listProducts, splitDescription } from './products';

const LIMIT = 12;
const PRICES = [
  { label: 'Todos os preços', min: '', max: '' },
  { label: 'Até R$ 2.000', min: '', max: '2000' },
  { label: 'R$ 2.000 a R$ 5.000', min: '2000', max: '5000' },
  { label: 'Acima de R$ 5.000', min: '5000', max: '' },
];

export function StorePage() {
  useTitle('Loja');
  const [params, setParams] = useSearchParams();
  const search = params.get('busca') ?? '';
  const sort = params.get('ordem') ?? 'RECENT';
  const min = params.get('min') ?? '';
  const max = params.get('max') ?? '';
  const page = Math.max(1, Math.trunc(Number(params.get('pagina'))) || 1);

  const query = new URLSearchParams({ page: String(page), limit: String(LIMIT), sort });
  if (search) query.set('search', search);
  if (min) query.set('minPrice', min);
  if (max) query.set('maxPrice', max);
  const { data, error, loading, reload } = useLoad(() => listProducts(query), query.toString());

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    next.delete('pagina');
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update({ busca: String(new FormData(event.currentTarget).get('busca')).trim() });
  }

  const pages = data ? Math.ceil(data.total / LIMIT) : 0;

  return (
    <div className="store">
      <header className="store-header">
        <h1>
          Loja. <span>Tecnologia para criar, trabalhar e ouvir melhor.</span>
        </h1>
        <form className="search" role="search" onSubmit={submit}>
          <input
            key={search}
            name="busca"
            type="search"
            defaultValue={search}
            placeholder="Buscar produtos"
            aria-label="Buscar produtos"
          />
          <button className="pill">Buscar</button>
        </form>
      </header>

      <div className="filters">
        <div className="chips" role="group" aria-label="Preço">
          {PRICES.map((price) => (
            <button
              key={price.label}
              aria-pressed={price.min === min && price.max === max}
              onClick={() => update({ min: price.min, max: price.max })}
            >
              {price.label}
            </button>
          ))}
        </div>
        <label className="sort">
          Ordenar por
          <select value={sort} onChange={(event) => update({ ordem: event.target.value })}>
            <option value="RECENT">Mais recentes</option>
            <option value="PRICE_ASC">Menor preço</option>
            <option value="PRICE_DESC">Maior preço</option>
          </select>
        </label>
      </div>

      {error && <Problem error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && !data.products.length && (
        <div className="notice">
          <h2>Nenhum produto encontrado</h2>
          <p>Tente outra palavra ou outra faixa de preço.</p>
          <button className="link" onClick={() => setParams({})}>
            Limpar filtros
          </button>
        </div>
      )}
      {data && data.products.length > 0 && (
        <ul className="cards" aria-busy={loading}>
          {data.products.map((product) => (
            <li key={product.id}>
              <Link className="card" to={`/produto/${product.id}`} state={{ product }} viewTransition>
                <h2>{product.name}</h2>
                <p>{splitDescription(product.description).tagline}</p>
                <p className="price">{product.stock > 0 ? money(product.price) : 'Esgotado'}</p>
                <div className="card-image">
                  <ProductImage product={product} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav className="pages" aria-label="Páginas">
          <button className="link" disabled={page <= 1} onClick={() => update({ pagina: String(page - 1) })}>
            Anterior
          </button>
          <span>
            Página {page} de {pages}
          </span>
          <button className="link" disabled={page >= pages} onClick={() => update({ pagina: String(page + 1) })}>
            Próxima
          </button>
        </nav>
      )}
    </div>
  );
}
