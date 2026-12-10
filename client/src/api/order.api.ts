import type { Appointment, Order } from '../types/cms';
import { request } from './httpClient';

export async function apiGetOrders(params?: {
  q?: string;
  status?: string;
  sortBy?: string;
  sortDir?: string;
}): Promise<{ success: boolean; data?: Order[]; total?: number; error?: string }> {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.status && params.status !== 'all') query.set('status', params.status);
  if (params?.sortBy) query.set('sortBy', params.sortBy);
  if (params?.sortDir) query.set('sortDir', params.sortDir);

  const qs = query.toString() ? `?${query.toString()}` : '';
  return request<Order[]>(`/api/orders${qs}`);
}

export async function apiSaveOrder(
  order: Partial<Order>
): Promise<{ success: boolean; data?: Order; error?: string }> {
  const isUpdate = !!order.id;
  const endpoint = isUpdate ? `/api/orders/${order.id}` : '/api/orders';
  const method = isUpdate ? 'PATCH' : 'POST';
  return request<Order>(endpoint, {
    method,
    body: JSON.stringify(order),
  });
}

export async function apiDeleteOrder(id: string): Promise<{ success: boolean; error?: string }> {
  return request(`/api/orders/${id}`, { method: 'DELETE' });
}

export async function apiCancelOrder(
  id: string,
  reason: string,
): Promise<{ success: boolean; data?: Order; error?: string }> {
  return request<Order>(`/api/orders/${id}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function apiGetOrderStatus(
  orderCode: string
): Promise<{ success: boolean; data?: Order; error?: string }> {
  return request<Order>(`/api/orders/status?orderCode=${encodeURIComponent(orderCode)}`);
}

export interface PaymentBankConfig {
  bankId: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  provider?: 'sepay' | 'casso' | 'payos' | 'generic';
  transferPrefix?: string;
  webhookPath: string;
  webhookSecretConfigured: boolean;
  isAccountConfigured?: boolean;
}

export interface AdminPaymentConfig extends PaymentBankConfig {
  webhookSecret: string;
  payosChecksumKey: string;
}

export interface PaymentWebhookLog {
  id: string;
  action: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export async function apiGetPaymentConfig(): Promise<{
  success: boolean;
  data?: PaymentBankConfig;
  error?: string;
}> {
  return request<PaymentBankConfig>('/api/payments/config');
}

export async function apiGetAdminPaymentConfig(): Promise<{
  success: boolean;
  data?: AdminPaymentConfig;
  logs?: PaymentWebhookLog[];
  error?: string;
}> {
  const res = await request<AdminPaymentConfig>('/api/payments/admin-config');
  return res as {
    success: boolean;
    data?: AdminPaymentConfig;
    logs?: PaymentWebhookLog[];
    error?: string;
  };
}

export async function apiSaveAdminPaymentConfig(
  cfg: Partial<AdminPaymentConfig>
): Promise<{ success: boolean; data?: AdminPaymentConfig; error?: string }> {
  return request<AdminPaymentConfig>('/api/payments/admin-config', {
    method: 'POST',
    body: JSON.stringify(cfg),
  });
}

export async function apiSimulatePayment(
  orderCode: string,
  amount: number
): Promise<{ success: boolean; matched?: boolean; data?: Order; error?: string }> {
  return request<Order>('/api/payments/simulate', {
    method: 'POST',
    body: JSON.stringify({
      gateway: 'ACB',
      orderCode,
      transferAmount: amount,
      content: `VPHONE ${orderCode.replace(/[^A-Za-z0-9]/g, '').toUpperCase()}`,
      referenceCode: `ACB-${Date.now()}`,
    }),
  });
}

export async function apiGetAppointments(): Promise<{
  success: boolean;
  data?: Appointment[];
  error?: string;
}> {
  return request<Appointment[]>('/api/appointments');
}

export async function apiSaveAppointment(
  appointment: Partial<Appointment>
): Promise<{ success: boolean; data?: Appointment; error?: string }> {
  const isUpdate = !!appointment.id;
  const endpoint = isUpdate ? `/api/appointments/${appointment.id}` : '/api/appointments';
  const method = isUpdate ? 'PATCH' : 'POST';
  return request<Appointment>(endpoint, {
    method,
    body: JSON.stringify(appointment),
  });
}

export async function apiDeleteAppointment(id: string): Promise<{ success: boolean; error?: string }> {
  return request(`/api/appointments/${id}`, { method: 'DELETE' });
}

