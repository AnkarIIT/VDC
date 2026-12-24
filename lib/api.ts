import type {
  Announcement,
  AuthResponse,
  BafbInterest,
  BafbTrack,
  EventItem,
  Profile,
  RegisterEventResponse,
  RegisteredEvent,
} from './types';

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? '').replace(/\/$/, '');
export const TOKEN_STORAGE_KEY = 'vdc_auth_token';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let code: string | undefined;
    try {
      const payload = (await response.json()) as { error?: string; code?: string };
      if (payload.error) message = payload.error;
      if (payload.code) code = payload.code;
    } catch {
      // Response body was not JSON.
    }
    // Expired/invalid session mid-flight: clear the stored token and notify
    // AuthProvider so route guards redirect to /login instead of looping
    // on Retry buttons. (Unauthenticated calls like login have no token.)
    if (response.status === 401 && token) {
      setStoredToken(null);
      try {
        window.dispatchEvent(new Event('vdc:unauthorized'));
      } catch {
        // Non-browser context — nothing to notify.
      }
    }
    throw new ApiError(message, response.status, code);
  }

  return (await response.json()) as T;
}

export interface PublicPreviewResponse {
  events: Pick<
    EventItem,
    'id' | 'slug' | 'title' | 'month_label' | 'date_time' | 'mode' | 'location' | 'summary' | 'image_key'
  >[];
  announcements: Announcement[];
}

export const api = {
  getPublicPreview() {
    return request<PublicPreviewResponse>('/api/public/preview');
  },

  signup(email: string, password: string) {
    return request<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  login(email: string, password: string) {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  googleDemo(email?: string) {
    return request<AuthResponse>('/api/auth/google-demo', {
      method: 'POST',
      body: JSON.stringify(email ? { email } : {}),
    });
  },

  getMe() {
    return request<Profile>('/api/me');
  },

  updateProfile(payload: {
    full_name: string;
    institution: string;
    interests: string[];
    onboarding_completed: boolean;
  }) {
    return request<Profile>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  getAnnouncements() {
    return request<Announcement[]>('/api/announcements');
  },

  getEvents() {
    return request<EventItem[]>('/api/events');
  },

  getEvent(id: string) {
    return request<EventItem>(`/api/events/${encodeURIComponent(id)}`);
  },

  registerEvent(id: string) {
    return request<RegisterEventResponse>(`/api/events/${encodeURIComponent(id)}/register`, {
      method: 'POST',
    });
  },

  getMyEvents() {
    return request<RegisteredEvent[]>('/api/my-events');
  },

  getBafbInterest() {
    return request<BafbInterest | null>('/api/bafb-interest');
  },

  submitBafbInterest(payload: { track: BafbTrack; note: string }) {
    return request<BafbInterest>('/api/bafb-interest', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
