import { api } from '../../shared/api';

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  imageUrl: string | null;
}

export interface ProductPage {
  products: Product[];
  total: number;
  page: number;
  limit: number;
}

export interface ProductInput {
  name: string;
  description: string;
  price: number;
  stock: number;
}

export const listProducts = (query: URLSearchParams) => api<ProductPage>(`/products?${query}`);
export const getProduct = (id: string) => api<Product>(`/products/${encodeURIComponent(id)}`);
export const listMine = (page: number) => api<ProductPage>(`/users/me/products?limit=20&page=${page}`);
export const removeProduct = (id: string) =>
  api<void>(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const saveProduct = (input: ProductInput, id?: string) =>
  id
    ? api<Product>(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: input })
    : api<Product>('/products', { method: 'POST', body: input });

export async function sendPhoto(id: string, file: File) {
  const body = new FormData();
  body.append('file', await preparePhoto(file), 'foto');
  return api<Product>(`/products/${encodeURIComponent(id)}/image`, { method: 'PUT', body });
}

// Redesenhar a foto descarta os metadados, como a localização.
async function preparePhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Não foi possível abrir essa foto. Use um arquivo JPEG, PNG ou WebP.');
  });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Não foi possível preparar essa foto.'))),
      'image/webp',
      0.86,
    ),
  );
}

export function splitDescription(description: string | null): { tagline: string; details: string } {
  const sentences = (description ?? '').trim().split(/(?<=[.!?])\s+/);
  let count = 1;
  while (count < sentences.length && sentences.slice(0, count + 1).join(' ').length <= 45) count++;
  return { tagline: sentences.slice(0, count).join(' '), details: sentences.slice(count).join(' ') };
}
