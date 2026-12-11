import type { CustomerProfile, Order } from '../types/cms';
import { request } from './httpClient';

export interface CustomerMeResult {
  success: boolean;
  authenticated?: boolean;
  data?: CustomerProfile | null;
  error?: string;
}

export async function apiCustomerMe(): Promise<CustomerMeResult> {
  return request<CustomerProfile | null>('/api/customer/me') as Promise<CustomerMeResult>;
}

export async function apiCustomerLogin(
  identifier: string,
  password: string,
): Promise<{ success: boolean; data?: CustomerProfile; error?: string }> {
  return request<CustomerProfile>('/api/customer/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
}

export async function apiCustomerRegister(payload: {
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  password: string;
}): Promise<{ success: boolean; data?: CustomerProfile; error?: string }> {
  return request<CustomerProfile>('/api/customer/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiCustomerLogout(): Promise<{ success: boolean; error?: string }> {
  return request('/api/customer/logout', { method: 'POST' });
}

export async function apiCustomerUpdateProfile(payload: {
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
}): Promise<{ success: boolean; data?: CustomerProfile; error?: string }> {
  return request<CustomerProfile>('/api/customer/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function apiCustomerGetOrders(): Promise<{
  success: boolean;
  data?: Order[];
  total?: number;
  error?: string;
}> {
  return request<Order[]>('/api/customer/orders');
}

export type UserRole = 'QUAN_TRI' | 'KHACH_HANG';

export interface AdminCustomerDto extends CustomerProfile {
  role?: UserRole;
  orderCount?: number;
}

export async function apiAdminGetCustomers(search = ''): Promise<{
  success: boolean;
  data?: AdminCustomerDto[];
  total?: number;
  error?: string;
}> {
  const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
  return request<AdminCustomerDto[]>(`/api/admin/customers${qs}`);
}

export async function apiAdminCreateCustomer(payload: {
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  password: string;
  role?: UserRole;
}): Promise<{ success: boolean; data?: AdminCustomerDto; error?: string }> {
  return request<AdminCustomerDto>('/api/admin/customers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiAdminUpdateCustomer(
  id: string,
  payload: {
    fullName: string;
    phone: string;
    email?: string;
    address?: string;
    password?: string;
    role?: UserRole;
  },
): Promise<{ success: boolean; data?: AdminCustomerDto; error?: string }> {
  return request<AdminCustomerDto>(`/api/admin/customers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function apiAdminDeleteCustomer(id: string): Promise<{ success: boolean; error?: string }> {
  return request(`/api/admin/customers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function apiCustomerForgotRequest(identifier: string): Promise<{
  success: boolean;
  data?: { maskedEmail?: string; code: string; message: string };
  error?: string;
}> {
  return request('/api/customer/forgot-password/request', {
    method: 'POST',
    body: JSON.stringify({ identifier }),
  });
}

export async function apiCustomerForgotReset(
  identifier: string,
  code: string,
  newPassword: string,
): Promise<{ success: boolean; message?: string; error?: string }> {
  return request('/api/customer/forgot-password/reset', {
    method: 'POST',
    body: JSON.stringify({ identifier, code, newPassword }),
  });
}

