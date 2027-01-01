import { useViewTransitionState } from 'react-router';
import type { Product } from './products';

export function ProductImage({ product, eager }: { product: Product; eager?: boolean }) {
  const opening = useViewTransitionState(`/produto/${product.id}`);
  if (!product.imageUrl) return <div className="no-photo">Sem foto</div>;
  return (
    <img
      src={product.imageUrl}
      alt={product.name}
      loading={eager ? 'eager' : 'lazy'}
      style={{ viewTransitionName: opening ? 'product-photo' : undefined }}
    />
  );
}
