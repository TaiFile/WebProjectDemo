import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { api } from '../../shared/api';
import { money } from '../../shared/format';
import { Loading, Problem, useTitle } from '../../shared/ui';
import { useLoad } from '../../shared/useLoad';
import { ProductImage } from '../products/ProductImage';
import { getProduct } from '../products/products';

export function CheckoutPage() {
  useTitle('Finalizar compra');
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const { data: product, error, reload } = useLoad(() => getProduct(id), id);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Error>();

  if (error) return <Problem error={error} onRetry={reload} />;
  if (!product) return <Loading />;

  const wanted = Math.trunc(Number(params.get('quantidade'))) || 1;
  const quantity = Math.min(Math.max(1, wanted), Math.max(1, product.stock));

  async function pay() {
    setBusy(true);
    setFailure(undefined);
    try {
      const { initPoint } = await api<{ initPoint: string }>('/payments/checkout', {
        method: 'POST',
        body: { productId: id, quantity },
      });
      location.assign(initPoint);
    } catch (cause) {
      setFailure(cause as Error);
      setBusy(false);
    }
  }

  return (
    <div className="panel panel-narrow">
      <h1>Confira seu pedido</h1>
      <div className="order">
        <div className="order-image">
          <ProductImage product={product} eager />
        </div>
        <div>
          <h2>{product.name}</h2>
          <Link className="link" to={`/produto/${product.id}`}>
            Alterar
          </Link>
        </div>
      </div>
      <dl className="totals">
        <div>
          <dt>Preço</dt>
          <dd>{money(product.price)}</dd>
        </div>
        <div>
          <dt>Quantidade</dt>
          <dd>{quantity}</dd>
        </div>
        <div className="totals-sum">
          <dt>Total</dt>
          <dd>{money(product.price * quantity)}</dd>
        </div>
      </dl>
      {failure && <Problem error={failure} />}
      {product.stock > 0 ? (
        <button className="pill pill-block" disabled={busy} onClick={pay}>
          {busy ? 'Abrindo o MercadoPago…' : 'Pagar com MercadoPago'}
        </button>
      ) : (
        <p className="notice">Este produto esgotou.</p>
      )}
      <p className="muted">O pagamento é feito na página do MercadoPago.</p>
    </div>
  );
}
