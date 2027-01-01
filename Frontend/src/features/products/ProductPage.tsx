import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { money } from '../../shared/format';
import { Loading, Problem, useTitle } from '../../shared/ui';
import { useLoad } from '../../shared/useLoad';
import { Lens } from './Lens';
import { ProductImage } from './ProductImage';
import { getProduct, type Product, splitDescription } from './products';

export function ProductPage() {
  const { id = '' } = useParams();
  const preview: Product | undefined = useLocation().state?.product;
  const { data, error, reload } = useLoad(() => getProduct(id), id);
  const product = [data, preview].find((candidate) => candidate?.id === id);
  const [quantity, setQuantity] = useState(1);
  useTitle(product?.name);

  if (error) return <Problem error={error} onRetry={reload} />;
  if (!product) return <Loading />;

  const { tagline, details } = splitDescription(product.description);
  const buyUrl = `/comprar/${product.id}?quantidade=${quantity}`;
  const available = product.stock > 0;

  return (
    <>
      <div className="local-nav">
        <div>
          <strong>{product.name}</strong>
          <span>{money(product.price)}</span>
          {available && (
            <Link className="pill pill-small" to={buyUrl}>
              Comprar
            </Link>
          )}
        </div>
      </div>
      <div className="product">
        <div className="product-image">
          <Lens src={product.imageUrl}>
            <ProductImage product={product} eager />
          </Lens>
        </div>
        <div className="product-info">
          <h1>{product.name}</h1>
          <p className="product-tagline">{tagline}</p>
          {details && <p>{details}</p>}
          <p className="product-price">{money(product.price)}</p>
          {available ? (
            <>
              <div className="quantity" role="group" aria-label="Quantidade">
                <span>Quantidade</span>
                <button aria-label="Diminuir" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}>
                  −
                </button>
                <output>{quantity}</output>
                <button
                  aria-label="Aumentar"
                  disabled={quantity >= product.stock}
                  onClick={() => setQuantity(quantity + 1)}
                >
                  +
                </button>
              </div>
              <Link className="pill pill-block" to={buyUrl}>
                Comprar
              </Link>
              <p className="muted">
                {product.stock <= 5 ? `Restam só ${product.stock} em estoque.` : 'Em estoque.'}
              </p>
            </>
          ) : (
            <p className="muted">Esgotado no momento.</p>
          )}
        </div>
      </div>
    </>
  );
}
