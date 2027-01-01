import type {
  AuthResponse,
  BusRoute,
  ChangePasswordPayload,
  CreateReportPayload,
  LoginPayload,
  RegisterPayload,
  Report,
  ReportComment,
  ReportStatus,
  ReportType,
  Season,
  UpdateReportPayload,
  User,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
const AUTH_TOKEN_KEY = 'ohrid-pulse:auth-token';

export function getStoredAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredAuthToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage failures
  }
}

interface ProblemDetails {
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('json')) {
      const data = (await response.json()) as ProblemDetails;
      if (data.detail) return data.detail;
      if (data.errors) {
        const firstFieldErrors = Object.values(data.errors).flat();
        if (firstFieldErrors.length > 0) return firstFieldErrors[0];
      }
      if (data.title) return data.title;
    }
  } catch {
    // Fall back to status text when response body isn't JSON
  }
  if (response.status === 401) {
    return 'Please sign in to perform this action.';
  }
  if (response.status === 403) {
    return 'You do not have permission to perform this action.';
  }
  if (response.status === 429) {
    return 'Too many requests. Please wait a moment and try again.';
  }
  return `Request failed (${response.status} ${response.statusText})`;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredAuthToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
  };

  if (token && !token.startsWith('local-preview:')) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...headers,
      ...(init?.headers as Record<string, string> | undefined),
    },
  });

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

// Auth endpoints
export function registerAccount(payload: RegisterPayload): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAccount(payload: LoginPayload): Promise<AuthResponse> {
  return requestJson<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCurrentUser(signal?: AbortSignal): Promise<User> {
  return requestJson<User>('/api/auth/me', { signal });
}

export function changePasswordApi(payload: ChangePasswordPayload): Promise<{ updated: boolean }> {
  return requestJson<{ updated: boolean }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// Public read endpoints
export function fetchRoutes(season?: Season, signal?: AbortSignal): Promise<BusRoute[]> {
  const params = new URLSearchParams();
  if (season) {
    params.set('season', season);
  }
  const query = params.toString();
  return requestJson<BusRoute[]>(`/api/routes${query ? `?${query}` : ''}`, { signal });
}

export function fetchReports(
  filters?: { type?: ReportType; status?: ReportStatus },
  signal?: AbortSignal,
): Promise<Report[]> {
  const params = new URLSearchParams();
  if (filters?.type) {
    params.set('type', filters.type);
  }
  if (filters?.status) {
    params.set('status', filters.status);
  }
  const query = params.toString();
  return requestJson<Report[]>(`/api/reports${query ? `?${query}` : ''}`, { signal });
}

export function fetchComments(reportId: number, signal?: AbortSignal): Promise<ReportComment[]> {
  return requestJson<ReportComment[]>(`/api/reports/${reportId}/comments`, { signal });
}

// Protected write endpoints
export function createReport(payload: CreateReportPayload): Promise<Report> {
  return requestJson<Report>('/api/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateReport(id: number, payload: UpdateReportPayload): Promise<Report> {
  return requestJson<Report>(`/api/reports/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function updateReportStatus(id: number, status: ReportStatus): Promise<Report> {
  return requestJson<Report>(`/api/reports/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function confirmReport(id: number): Promise<Report> {
  return requestJson<Report>(`/api/reports/${id}/confirm`, {
    method: 'POST',
  });
}

export function deleteReport(id: number): Promise<void> {
  return requestJson<void>(`/api/reports/${id}`, {
    method: 'DELETE',
  });
}

export function createComment(reportId: number, body: string): Promise<ReportComment> {
  return requestJson<ReportComment>(`/api/reports/${reportId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}

export function deleteComment(reportId: number, commentId: number): Promise<void> {
  return requestJson<void>(`/api/reports/${reportId}/comments/${commentId}`, {
    method: 'DELETE',
  });
}
