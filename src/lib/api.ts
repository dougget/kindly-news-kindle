import type { ApiResponse } from '@shared/types';
const getAuthHeaders = () => {
  const token = localStorage.getItem('kindly_token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};
export const api = {
  async get<T>(path: string): Promise<T> {
    const res = await fetch(path, { headers: getAuthHeaders() });
    const json = await res.json() as ApiResponse<T>;
    if (!json.success) throw new Error(json.error || 'API Error');
    return json.data as T;
  },
  async post<T>(path: string, body: any): Promise<T> {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(body)
    });
    const json = await res.json() as ApiResponse<T>;
    if (!json.success) throw new Error(json.error || 'API Error');
    return json.data as T;
  },
  async delete<T>(path: string): Promise<T> {
    const res = await fetch(path, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    const json = await res.json() as ApiResponse<T>;
    if (!json.success) throw new Error(json.error || 'API Error');
    return json.data as T;
  }
};