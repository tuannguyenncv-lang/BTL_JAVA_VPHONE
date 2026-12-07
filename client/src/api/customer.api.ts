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

