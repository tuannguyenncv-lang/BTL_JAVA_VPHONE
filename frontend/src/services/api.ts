import {
  AdminUser,
  Appointment,
  Article,
  BrandCategory,
  HeroConfig,
  MediaBreadcrumb,
  MediaFile,
  MediaFolder,
  MediaListData,
  Order,
  Product,
  StoreInfo,
  VideoShowcaseConfig,
} from '../types/cms';

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; total?: number; error?: string }> {
  try {
    const res = await fetch(endpoint, {
      credentials: 'include',
      ...options,
      headers: {
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(options.headers || {}),
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: json.error || `Lỗi máy chủ (${res.status})` };
    }
    return json;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.';
    return { success: false, error: message };
  }
}

// --- AUTHENTICATION ---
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

// --- OVERVIEW STATS ---
export interface OverviewStats {
  productCount: number;
  brandCount: number;
  articleCount: number;
  orderCount: number;
  totalRevenue: number;
  pendingOrderCount: number;
  appointmentCount: number;
}

export async function apiGetOverview(): Promise<{ success: boolean; data?: OverviewStats; error?: string }> {
  return request<OverviewStats>('/api/overview');
}

// --- PUBLIC STOREFRONT ---
export interface PublicStorefrontData {
  hero: HeroConfig;
  videoShowcase: VideoShowcaseConfig;
  storeInfo: StoreInfo;
  brands: BrandCategory[];
  products: Product[];
  articles: Article[];
}

export async function apiGetPublicStorefront(): Promise<PublicStorefrontData | null> {
  try {
    const res = await fetch('/api/public-storefront', { credentials: 'include' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// --- PRODUCTS ---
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

export async function apiGetProductBySlug(slug: string): Promise<{ success: boolean; data?: Product; error?: string }> {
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

// --- BRANDS ---
export async function apiGetBrands(): Promise<{ success: boolean; data?: BrandCategory[]; error?: string }> {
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

// --- ARTICLES ---
export async function apiGetArticles(params?: {
  q?: string;
  sortBy?: string;
  sortDir?: string;
}): Promise<{ success: boolean; data?: Article[]; total?: number; error?: string }> {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.sortBy) query.set('sortBy', params.sortBy);
  if (params?.sortDir) query.set('sortDir', params.sortDir);

  const qs = query.toString() ? `?${query.toString()}` : '';
  return request<Article[]>(`/api/articles${qs}`);
}

export async function apiGetArticleBySlug(slug: string): Promise<{ success: boolean; data?: Article; error?: string }> {
  return request<Article>(`/api/articles/slug/${encodeURIComponent(slug)}`);
}

export async function apiSaveArticle(
  article: Partial<Article>
): Promise<{ success: boolean; data?: Article; error?: string }> {
  const isUpdate = !!article.id;
  const endpoint = isUpdate ? `/api/articles/${article.id}` : '/api/articles';
  const method = isUpdate ? 'PUT' : 'POST';
  return request<Article>(endpoint, {
    method,
    body: JSON.stringify(article),
  });
}

export async function apiDeleteArticle(id: string): Promise<{ success: boolean; error?: string }> {
  return request(`/api/articles/${id}`, { method: 'DELETE' });
}

// --- ORDERS ---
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

export async function apiGetOrderStatus(orderCode: string): Promise<{ success: boolean; data?: Order; error?: string }> {
  return request<Order>(`/api/orders/status?orderCode=${encodeURIComponent(orderCode)}`);
}

export interface PaymentBankConfig {
  bankId: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  webhookPath: string;
  webhookSecretConfigured: boolean;
}

export async function apiGetPaymentConfig(): Promise<{ success: boolean; data?: PaymentBankConfig; error?: string }> {
  return request<PaymentBankConfig>('/api/payments/config');
}

export async function apiSimulatePayment(orderCode: string, amount: number): Promise<{ success: boolean; matched?: boolean; data?: Order; error?: string }> {
  return request<Order>('/api/payments/simulate', {
    method: 'POST',
    body: JSON.stringify({ orderCode, amount, transactionId: `DEMO-${Date.now()}` }),
  });
}

// --- APPOINTMENTS ---
export async function apiGetAppointments(): Promise<{ success: boolean; data?: Appointment[]; error?: string }> {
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

// --- APPEARANCE & HERO/VIDEO ---
export async function apiGetAppearance(): Promise<{
  success: boolean;
  data?: { hero: HeroConfig; videoShowcase: VideoShowcaseConfig };
  error?: string;
}> {
  return request<{ hero: HeroConfig; videoShowcase: VideoShowcaseConfig }>('/api/appearance');
}

export async function apiSaveAppearance(
  appearance: { hero?: HeroConfig; videoShowcase?: VideoShowcaseConfig }
): Promise<{ success: boolean; error?: string }> {
  return request('/api/appearance', {
    method: 'POST',
    body: JSON.stringify(appearance),
  });
}

// --- STORE SETTINGS ---
export async function apiGetSettings(): Promise<{ success: boolean; data?: StoreInfo; error?: string }> {
  return request<StoreInfo>('/api/settings');
}

export async function apiSaveSettings(storeInfo: StoreInfo): Promise<{ success: boolean; error?: string }> {
  return request('/api/settings', {
    method: 'POST',
    body: JSON.stringify(storeInfo),
  });
}

// --- MEDIA MANAGER ---
export async function apiMediaList(params?: {
  folderId?: string | null;
  q?: string;
}): Promise<{ success: boolean; data?: MediaListData; error?: string }> {
  const query = new URLSearchParams();
  if (params?.folderId) query.set('folderId', params.folderId);
  if (params?.q) query.set('q', params.q);
  const qs = query.toString() ? `?${query.toString()}` : '';
  const res = await request<MediaListData>(`/api/media/list${qs}`);
  return res.success && res.data ? { success: true, data: res.data } : { success: false, error: res.error };
}

export async function apiMediaCreateFolder(
  name: string,
  parentId?: string | null
): Promise<{ success: boolean; folder?: MediaFolder; error?: string }> {
  const res = await request<MediaFolder>('/api/media/create_folder', {
    method: 'POST',
    body: JSON.stringify({ name, parentId: parentId || null }),
  });
  return res.success && res.data ? { success: true, folder: res.data } : { success: false, error: res.error };
}

export async function apiMediaRename(
  type: 'folder' | 'file',
  id: string,
  name: string
): Promise<{ success: boolean; error?: string }> {
  return request('/api/media/rename', {
    method: 'POST',
    body: JSON.stringify({ type, id, name }),
  });
}

export async function apiMediaMove(
  items: { type: 'folder' | 'file'; id: string }[],
  targetFolderId: string | null
): Promise<{ success: boolean; error?: string }> {
  return request('/api/media/move', {
    method: 'POST',
    body: JSON.stringify({ items, targetFolderId: targetFolderId || null }),
  });
}

export async function apiMediaUpload(
  files: File[],
  options?: { folderId?: string | null; replaceFileId?: string }
): Promise<{ success: boolean; files?: MediaFile[]; error?: string }> {
  const formData = new FormData();
  if (options?.folderId) formData.append('folderId', options.folderId);
  if (options?.replaceFileId) formData.append('replaceFileId', options.replaceFileId);
  files.forEach((f) => formData.append('files[]', f));

  const res = await request<{ files: MediaFile[] }>('/api/media/upload', {
    method: 'POST',
    body: formData,
  });
  return res.success && res.data ? { success: true, files: res.data.files } : { success: false, error: res.error };
}

export async function apiMediaDelete(
  items: { type: 'folder' | 'file'; id: string }[]
): Promise<{ success: boolean; error?: string }> {
  return request('/api/media/delete', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}

