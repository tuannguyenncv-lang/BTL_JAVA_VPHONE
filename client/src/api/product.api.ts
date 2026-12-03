import type { Product } from '../types/cms';
import { request } from './httpClient';

export async function apiGetProducts(params?: {
  q?: string;
  category?: string;
  status?: string;
  sortBy?: string;
  sortDir?: string;
}): Promise<{ success: boolean; data?: Product[]; total?: number; error?: string }> {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.category && params.category !== 'all') query.set('category', params.category);
  if (params?.status && params.status !== 'all') query.set('status', params.status);
  if (params?.sortBy) query.set('sortBy', params.sortBy);
  if (params?.sortDir) query.set('sortDir', params.sortDir);

  const qs = query.toString() ? `?${query.toString()}` : '';
  return request<Product[]>(`/api/products${qs}`);
}

export async function apiGetProductBySlug(
  slug: string
): Promise<{ success: boolean; data?: Product; error?: string }> {
  return request<Product>(`/api/products/slug/${encodeURIComponent(slug)}`);
}

export async function apiSaveProduct(
  product: Partial<Product>
): Promise<{ success: boolean; data?: Product; error?: string }> {
  const isUpdate = !!product.id;
  const endpoint = isUpdate ? `/api/products/${product.id}` : '/api/products';
  const method = isUpdate ? 'PUT' : 'POST';
  return request<Product>(endpoint, {
    method,
    body: JSON.stringify(product),
  });
}

export async function apiDeleteProduct(id: string): Promise<{ success: boolean; error?: string }> {
  return request(`/api/products/${id}`, { method: 'DELETE' });
}

