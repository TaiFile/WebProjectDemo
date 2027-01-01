import { type FormEvent, useState } from 'react';
import { money } from '../../shared/format';
import { Field, Loading, Problem, useTitle } from '../../shared/ui';
import { useLoad } from '../../shared/useLoad';
import { ProductImage } from './ProductImage';
import { listMine, type Product, removeProduct, saveProduct, sendPhoto } from './products';

export function SellPage() {
  useTitle('Vender');
  const [page, setPage] = useState(1);
  const { data, error, reload } = useLoad(() => listMine(page), String(page));
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [failure, setFailure] = useState<Error>();

  async function remove(product: Product) {
    if (!confirm(`Excluir "${product.name}"? Ele sai da loja.`)) return;
    setFailure(undefined);
    try {
      await removeProduct(product.id);
      if (data?.products.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (cause) {
      setFailure(cause as Error);
    }
  }

  return (
    <div className="panel">
      <header className="panel-header">
        <h1>Seus produtos</h1>
        {!editing && (
          <button className="pill" onClick={() => setEditing('new')}>
            Cadastrar produto
          </button>
        )}
      </header>

      {editing && (
        <ProductForm
          key={editing === 'new' ? 'new' : editing.id}
          product={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
      {failure && <Problem error={failure} />}
      {error && <Problem error={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && !data.products.length && !editing && (
        <p className="notice">Você ainda não tem produtos à venda.</p>
      )}
      <ul className="rows">
        {data?.products.map((product) => (
          <li key={product.id}>
            <div className="row-image">
              <ProductImage product={product} />
            </div>
            <div className="row-main">
              <strong>{product.name}</strong>
              <span>
                {money(product.price)}, {product.stock} em estoque
              </span>
            </div>
            <button className="link" aria-label={`Editar ${product.name}`} onClick={() => setEditing(product)}>
              Editar
            </button>
            <button
              className="link link-danger"
              aria-label={`Excluir ${product.name}`}
              onClick={() => remove(product)}
            >
              Excluir
            </button>
          </li>
        ))}
      </ul>
      {data && data.total > data.limit && (
        <nav className="pages" aria-label="Páginas">
          <button className="link" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Anterior
          </button>
          <span>Página {page}</span>
          <button
            className="link"
            disabled={page * data.limit >= data.total}
            onClick={() => setPage(page + 1)}
          >
            Próxima
          </button>
        </nav>
      )}
    </div>
  );
}

function ProductForm(props: { product?: Product; onClose: () => void; onSaved: () => void }) {
  // Se só a foto falhar, tentar de novo não pode cadastrar o produto duas vezes.
  const [saved, setSaved] = useState(props.product);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const photo = form.get('photo');
    setBusy(true);
    setError(undefined);
    try {
      const product = await saveProduct(
        {
          name: String(form.get('name')).trim(),
          description: String(form.get('description')).trim(),
          price: Number(form.get('price')),
          stock: Number(form.get('stock')),
        },
        saved?.id,
      );
      setSaved(product);
      props.onSaved();
      if (photo instanceof File && photo.size > 0) {
        await sendPhoto(product.id, photo);
        props.onSaved();
      }
      props.onClose();
    } catch (cause) {
      setError(cause as Error);
      setBusy(false);
    }
  }

  return (
    <form className="form form-boxed" onSubmit={submit}>
      <h2>{props.product ? 'Editar produto' : 'Cadastrar produto'}</h2>
      <Field label="Nome">
        <input name="name" required maxLength={255} defaultValue={saved?.name} autoFocus />
      </Field>
      <Field label="Descrição" hint="A primeira frase vira o subtítulo na vitrine.">
        <textarea name="description" rows={3} defaultValue={saved?.description ?? ''} />
      </Field>
      <div className="form-pair">
        <Field label="Preço (R$)">
          <input name="price" type="number" min="0.01" max="99999999" step="0.01" required defaultValue={saved?.price} />
        </Field>
        <Field label="Estoque">
          <input name="stock" type="number" min="0" max="999999" step="1" required defaultValue={saved?.stock ?? 1} />
        </Field>
      </div>
      <Field label="Foto" hint="JPEG, PNG ou WebP. Fundo transparente fica melhor.">
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
      </Field>
      {error && <Problem error={error} />}
      <div className="actions">
        <button className="pill" disabled={busy}>
          {busy ? 'Salvando…' : 'Salvar'}
        </button>
        <button type="button" className="link" onClick={props.onClose}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
