import type {
  Article,
  BrandCategory,
  HeroConfig,
  Product,
  StoreInfo,
  VideoShowcaseConfig,
} from '../types/cms';
import { request } from './httpClient';

export interface OverviewStats {
  productCount: number;
  brandCount: number;
  articleCount: number;
  orderCount: number;
  totalRevenue: number;
  pendingOrderCount: number;
  appointmentCount: number;
}

export async function apiGetOverview(): Promise<{
  success: boolean;
  data?: OverviewStats;
  error?: string;
}> {
  return request<OverviewStats>('/api/overview');
}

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

