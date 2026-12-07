const API_URL = 'https://weathered-hamlet.1wp.site/api';

export async function getStoredToken(): Promise<string | null> {
  const result = await chrome.storage.local.get('pe_token');
  return result.pe_token || null;
}

export async function setStoredToken(token: string | null): Promise<void> {
  if (token) {
    await chrome.storage.local.set({ pe_token: token });
  } else {
    await chrome.storage.local.remove('pe_token');
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!response.ok) {
    if (response.status === 401) {
      await setStoredToken(null);
      throw new Error('Unauthorized');
    }
    const err = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(err.message || `HTTP ${response.status}`);
  }

  if (response.status === 204) return undefined as T;
  return response.json();
}

export const api = {
  get: <T>(path: string) => apiRequest<T>(path),
  post: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    }),
  delete: <T>(path: string) => apiRequest<T>(path, { method: 'DELETE' }),
};
