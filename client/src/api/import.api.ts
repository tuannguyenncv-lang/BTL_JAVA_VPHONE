import type { ImportReceipt } from '../types/cms';
import { request } from './httpClient';

export async function apiGetImports(params?: {
  q?: string;
  supplierId?: string;
  status?: string;
  sortBy?: string;
  sortDir?: string;
}): Promise<{ success: boolean; data?: ImportReceipt[]; total?: number; error?: string }> {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.supplierId && params.supplierId !== 'all') {
    query.set('supplierId', params.supplierId);
  }
  if (params?.status && params.status !== 'all') query.set('status', params.status);
  if (params?.sortBy) query.set('sortBy', params.sortBy);
  if (params?.sortDir) query.set('sortDir', params.sortDir);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return request<ImportReceipt[]>(`/api/imports${qs}`);
}

export async function apiSaveImport(
  receipt: Partial<ImportReceipt>
): Promise<{ success: boolean; data?: ImportReceipt; error?: string }> {
  const isUpdate = !!receipt.id;
  const endpoint = isUpdate ? `/api/imports/${receipt.id}` : '/api/imports';
  const method = isUpdate ? 'PUT' : 'POST';
  return request<ImportReceipt>(endpoint, {
    method,
    body: JSON.stringify(receipt),
  });
}

export async function apiDeleteImport(
  id: string
): Promise<{ success: boolean; error?: string }> {
  return request(`/api/imports/${id}`, { method: 'DELETE' });
}

