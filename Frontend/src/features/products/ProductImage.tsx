import type { Product } from './products';

export function ProductImage({ product, eager }: { product: Product; eager?: boolean }) {
  if (!product.imageUrl) return <div className="no-photo">Sem foto</div>;
  return <img src={product.imageUrl} alt={product.name} loading={eager ? 'eager' : 'lazy'} />;
}
