import { Link } from 'react-router';
import { Loading, Problem, useTitle } from '../../shared/ui';
import { useLoad } from '../../shared/useLoad';
import { ProductImage } from './ProductImage';
import { listProducts, type Product, splitDescription } from './products';

export function HomePage() {
  useTitle();
  const { data, error, reload } = useLoad(() => listProducts(new URLSearchParams({ limit: '8' })), 'home');

  if (error) return <Problem error={error} onRetry={reload} />;
  if (!data) return <Loading />;
  if (!data.products.length) {
    return (
      <div className="notice">
        <h1>A vitrine está vazia</h1>
        <p>Cadastre o primeiro produto para ele aparecer aqui.</p>
        <Link className="pill" to="/vender">
          Cadastrar produto
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="sr-only">Vetor, loja de tecnologia</h1>
      <div className="tiles">
        {data.products.map((product, index) => (
          <Tile key={product.id} product={product} index={index} />
        ))}
      </div>
    </>
  );
}

const DARK_TILES = [1, 2, 5, 6];

function Tile({ product, index }: { product: Product; index: number }) {
  const classes = ['tile', index < 2 && 'tile-wide', DARK_TILES.includes(index) && 'tile-dark'];
  return (
    <section className={classes.filter(Boolean).join(' ')}>
      <div className="tile-copy">
        <h2>{product.name}</h2>
        <p>{splitDescription(product.description).tagline}</p>
        <div className="actions">
          <Link
            className="pill"
            to={`/produto/${product.id}`}
            state={{ product }}
            viewTransition
            aria-label={`Saiba mais sobre ${product.name}`}
          >
            Saiba mais
          </Link>
          {product.stock > 0 && (
            <Link
              className="pill pill-outline"
              to={`/comprar/${product.id}`}
              aria-label={`Comprar ${product.name}`}
            >
              Comprar
            </Link>
          )}
        </div>
      </div>
      <div className="tile-image">
        <ProductImage product={product} eager={index < 2} />
      </div>
    </section>
  );
}
