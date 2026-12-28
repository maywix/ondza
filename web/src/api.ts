import type { BillingInfo, Creator, HomeData, Playlist, Track, User } from './types';

const TOKEN_KEY = 'trucwax_auth_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;
  data?: any;

  constructor(message: string, status: number, code?: string, data?: any) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  const token = getStoredToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await res.text();
  let json: any = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = {};
  }

  if (!res.ok) {
    throw new ApiError(
      json.error || `Erreur serveur (${res.status})`,
      res.status,
      json.code,
      json
    );
  }

  return json as T;
}

export const api = {
  // Auth
  me: () => request<{ user: User | null }>('/api/auth/me'),
  login: async (identifier: string, password: string) => {
    const res = await request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setStoredToken(res.token);
    return res;
  },
  register: async (payload: {
    email: string;
    username: string;
    displayName: string;
    password: string;
  }) => {
    const res = await request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(res.token);
    return res;
  },
  logout: async () => {
    await request('/api/auth/logout', { method: 'POST' });
    setStoredToken(null);
  },
  updateProfile: (formData: FormData) =>
    request<{ user: User }>('/api/auth/profile', {
      method: 'PATCH',
      body: formData,
    }),

  // Home & Tracks
  getHome: () => request<HomeData>('/api/tracks/home'),
  getTracks: (params?: {
    q?: string;
    genre?: string;
    sort?: 'recent' | 'popular' | 'trending';
    mine?: boolean;
    liked?: boolean;
    userId?: string;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.genre) qs.set('genre', params.genre);
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.mine) qs.set('mine', '1');
    if (params?.liked) qs.set('liked', '1');
    if (params?.userId) qs.set('userId', params.userId);
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ tracks: Track[] }>(`/api/tracks${suffix}`);
  },
  getTrack: (id: string) => request<{ track: Track }>(`/api/tracks/${id}`),
  uploadTrack: (
    formData: FormData,
    onProgress?: (percent: number) => void
  ): Promise<{ track: Track; user: User }> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/tracks');
      xhr.withCredentials = true;
      const token = getStoredToken();
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && onProgress) {
          onProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };

      xhr.onload = () => {
        let json: any = {};
        try {
          json = xhr.responseText ? JSON.parse(xhr.responseText) : {};
        } catch {
          json = {};
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(json);
        } else {
          reject(new ApiError(json.error || 'Échec de l’upload.', xhr.status, json.code, json));
        }
      };

      xhr.onerror = () => reject(new ApiError('Erreur réseau lors de l’envoi.', 0));
      xhr.send(formData);
    });
  },
  updateTrack: (id: string, data: Partial<Track>) =>
    request<{ track: Track }>(`/api/tracks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteTrack: (id: string) =>
    request<{ ok: boolean; user: User }>(`/api/tracks/${id}`, { method: 'DELETE' }),
  recordPlay: (id: string) => request<{ ok: boolean }>(`/api/tracks/${id}/play`, { method: 'POST' }),
  toggleLike: (id: string) =>
    request<{ liked: boolean; likesCount: number }>(`/api/tracks/${id}/like`, { method: 'POST' }),

  // Playlists
  getPlaylists: (mine = false) =>
    request<{ playlists: Playlist[] }>(`/api/playlists${mine ? '?mine=1' : ''}`),
  getPlaylist: (id: string) =>
    request<{ playlist: Playlist; tracks: Track[] }>(`/api/playlists/${id}`),
  createPlaylist: (title: string, description = '', isPublic = true) =>
    request<{ playlist: Playlist }>('/api/playlists', {
      method: 'POST',
      body: JSON.stringify({ title, description, isPublic }),
    }),
  deletePlaylist: (id: string) => request(`/api/playlists/${id}`, { method: 'DELETE' }),
  addTrackToPlaylist: (playlistId: string, trackId: string) =>
    request(`/api/playlists/${playlistId}/tracks`, {
      method: 'POST',
      body: JSON.stringify({ trackId }),
    }),
  removeTrackFromPlaylist: (playlistId: string, trackId: string) =>
    request(`/api/playlists/${playlistId}/tracks/${trackId}`, { method: 'DELETE' }),

  // Users / Artists
  getCreators: () => request<{ users: Creator[] }>('/api/users'),
  getArtist: (username: string) =>
    request<{ artist: Creator; tracks: Track[] }>(`/api/users/${encodeURIComponent(username)}`),

  // Billing & Quota
  getBillingStatus: () =>
    request<{ user: User; billing: BillingInfo }>('/api/billing/status'),
  createCheckout: () => request<{ url: string }>('/api/billing/checkout', { method: 'POST' }),
  openBillingPortal: () => request<{ url: string }>('/api/billing/portal', { method: 'POST' }),
  demoUpgrade: (plan: 'pro' | 'free' = 'pro') =>
    request<{ user: User }>('/api/billing/demo-upgrade', {
      method: 'POST',
      body: JSON.stringify({ plan }),
    }),
};

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatMinutesPrecise(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (s === 0) return `${m} min`;
  return `${m} min ${String(s).padStart(2, '0')} s`;
}

export function formatPlays(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace('.', ',')} M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace('.', ',')} k`;
  return String(count);
}
