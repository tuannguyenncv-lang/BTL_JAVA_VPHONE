import type { HeroConfig, StoreInfo, VideoShowcaseConfig } from '../types/cms';
import { request } from './httpClient';

export async function apiGetAppearance(): Promise<{
  success: boolean;
  data?: { hero: HeroConfig; videoShowcase: VideoShowcaseConfig };
  error?: string;
}> {
  return request<{ hero: HeroConfig; videoShowcase: VideoShowcaseConfig }>('/api/appearance');
}

export async function apiSaveAppearance(appearance: {
  hero?: HeroConfig;
  videoShowcase?: VideoShowcaseConfig;
}): Promise<{ success: boolean; error?: string }> {
  return request('/api/appearance', {
    method: 'POST',
    body: JSON.stringify(appearance),
  });
}

export async function apiGetSettings(): Promise<{
  success: boolean;
  data?: StoreInfo;
  error?: string;
}> {
  return request<StoreInfo>('/api/settings');
}

export async function apiSaveSettings(storeInfo: StoreInfo): Promise<{ success: boolean; error?: string }> {
  return request('/api/settings', {
    method: 'POST',
    body: JSON.stringify(storeInfo),
  });
}

