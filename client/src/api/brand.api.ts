import type { BrandCategory } from '../types/cms';
import { request } from './httpClient';

export async function apiGetBrands(): Promise<{
  success: boolean;
  data?: BrandCategory[];
  error?: string;
}> {
  return request<BrandCategory[]>('/api/brands');
}

export async function apiSaveBrand(
  brand: Partial<BrandCategory>
): Promise<{ success: boolean; data?: BrandCategory; error?: string }> {
  const isUpdate = !!brand.id;
  const endpoint = isUpdate ? `/api/brands/${brand.id}` : '/api/brands';
  const method = isUpdate ? 'PUT' : 'POST';
  return request<BrandCategory>(endpoint, {
    method,
    body: JSON.stringify(brand),
  });
}

export async function apiDeleteBrand(id: string): Promise<{ success: boolean; error?: string }> {
  return request(`/api/brands/${id}`, { method: 'DELETE' });
}

