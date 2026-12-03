import type { MediaFile, MediaFolder, MediaListData } from '../types/cms';
import { request } from './httpClient';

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

