import type { Supplier } from '../types/cms';
import { request } from './httpClient';

export async function apiGetSuppliers(params?: {
  q?: string;
  status?: string;
  sortBy?: string;
  sortDir?: string;
}): Promise<{ success: boolean; data?: Supplier[]; total?: number; error?: string }> {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.status && params.status !== 'all') query.set('status', params.status);
  if (params?.sortBy) query.set('sortBy', params.sortBy);
  if (params?.sortDir) query.set('sortDir', params.sortDir);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return request<Supplier[]>(`/api/suppliers${qs}`);
}

export async function apiSaveSupplier(
  supplier: Partial<Supplier>
): Promise<{ success: boolean; data?: Supplier; error?: string }> {
  const isUpdate = !!supplier.id;
  const endpoint = isUpdate ? `/api/suppliers/${supplier.id}` : '/api/suppliers';
  const method = isUpdate ? 'PUT' : 'POST';
  return request<Supplier>(endpoint, {
    method,
    body: JSON.stringify(supplier),
  });
}

export async function apiDeleteSupplier(
  id: string
): Promise<{ success: boolean; error?: string }> {
  return request(`/api/suppliers/${id}`, { method: 'DELETE' });
}

