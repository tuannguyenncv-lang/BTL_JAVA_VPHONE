import type { Article } from '../types/cms';
import { request } from './httpClient';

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

export async function apiGetArticleBySlug(
  slug: string
): Promise<{ success: boolean; data?: Article; error?: string }> {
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

