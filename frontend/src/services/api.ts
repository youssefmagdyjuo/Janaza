import type {
  Cemetery,
  CreateFuneralInput,
  DuplicateCheckResult,
  FuneralNotice,
  Mosque,
  NotificationPreferences,
  UserProfile,
} from '@/types/models';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'janaza_auth_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message?: string) {
    super(message ?? code);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = getStoredToken();
  if (token && options.auth !== false) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data.error ?? 'REQUEST_FAILED', data.message);
  }
  return data as T;
}

export const api = {
  // Auth
  register(displayName: string, email: string, password: string) {
    return request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: { displayName, email, password },
      auth: false,
    });
  },
  login(email: string, password: string) {
    return request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    });
  },
  googleLogin(idToken: string) {
    return request<{ token: string; user: UserProfile }>('/api/auth/google', {
      method: 'POST',
      body: { idToken },
      auth: false,
    });
  },
  getMe() {
    return request<{ user: UserProfile }>('/api/auth/me');
  },
  updatePreferences(prefs: NotificationPreferences) {
    return request<{ user: UserProfile }>('/api/auth/preferences', {
      method: 'PATCH',
      body: prefs,
    });
  },
  deleteAccount() {
    return request<{ deleted: boolean }>('/api/auth/account', {
      method: 'DELETE',
    });
  },

  // Mosques & Cemeteries
  listMosques(cityId?: string, q?: string) {
    const params = new URLSearchParams();
    if (cityId && cityId !== 'all') params.set('cityId', cityId);
    if (q?.trim()) params.set('q', q.trim());
    const qs = params.toString();
    return request<{ mosques: Mosque[] }>(`/api/mosques${qs ? `?${qs}` : ''}`);
  },
  listCemeteries(cityId?: string) {
    const qs = cityId && cityId !== 'all' ? `?cityId=${encodeURIComponent(cityId)}` : '';
    return request<{ cemeteries: Cemetery[] }>(`/api/cemeteries${qs}`);
  },

  // Funerals
  listActiveFunerals(params?: { cityId?: string; date?: string; q?: string }) {
    const sp = new URLSearchParams();
    if (params?.cityId && params.cityId !== 'all') sp.set('cityId', params.cityId);
    if (params?.date && params.date !== 'all') sp.set('date', params.date);
    if (params?.q?.trim()) sp.set('q', params.q.trim());
    const qs = sp.toString();
    return request<{ notices: FuneralNotice[] }>(`/api/funerals${qs ? `?${qs}` : ''}`);
  },
  listMyFunerals() {
    return request<{ notices: FuneralNotice[] }>('/api/funerals/mine');
  },
  getFuneral(id: string) {
    return request<{ notice: FuneralNotice }>(`/api/funerals/${encodeURIComponent(id)}`);
  },
  checkSoftDuplicate(params: {
    mosqueId?: string;
    customMosqueName?: string;
    prayerTime: string;
  }) {
    const sp = new URLSearchParams({ prayerTime: params.prayerTime });
    if (params.mosqueId) sp.set('mosqueId', params.mosqueId);
    if (params.customMosqueName) sp.set('customMosqueName', params.customMosqueName);
    return request<DuplicateCheckResult>(`/api/funerals/check-duplicate?${sp.toString()}`);
  },
  createFuneral(input: CreateFuneralInput) {
    return request<{ notice: FuneralNotice; createdMosque?: Mosque }>('/api/funerals', {
      method: 'POST',
      body: input,
    });
  },
  deleteFuneral(id: string) {
    return request<{ notice: FuneralNotice }>(`/api/funerals/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
  toggleConfirm(id: string) {
    return request<{ notice: FuneralNotice }>(
      `/api/funerals/${encodeURIComponent(id)}/confirm`,
      { method: 'POST' }
    );
  },
  claimFuneral(id: string, relationship: string, note?: string) {
    return request<{ notice: FuneralNotice }>(
      `/api/funerals/${encodeURIComponent(id)}/claim`,
      { method: 'POST', body: { relationship, note } }
    );
  },
  reportFuneral(id: string, reason: string, details?: string) {
    return request<{ notice: FuneralNotice }>(
      `/api/funerals/${encodeURIComponent(id)}/report`,
      { method: 'POST', body: { reason, details } }
    );
  },
};
