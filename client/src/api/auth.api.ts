import type { AdminUser } from '../types/cms';
import { request } from './httpClient';

export async function apiLogin(
  username: string,
  password: string
): Promise<{ success: boolean; user?: AdminUser; error?: string }> {
  const res = await request<{ user: AdminUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  if (res.success && res.data?.user) return { success: true, user: res.data.user };
  return { success: false, error: res.error || 'Đăng nhập không thành công.' };
}

export async function apiLogout(): Promise<boolean> {
  const res = await request('/api/auth/logout', { method: 'POST' });
  return res.success;
}

export async function apiGetMe(): Promise<{ success: boolean; user?: AdminUser; error?: string }> {
  const res = await request<{ user: AdminUser }>('/api/auth/me');
  if (res.success && res.data?.user) return { success: true, user: res.data.user };
  return { success: false, error: res.error };
}

