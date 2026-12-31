import type {
  BusRoute,
  CreateReportPayload,
  Report,
  ReportStatus,
  ReportType,
  Season,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');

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
  return `Request failed (${response.status} ${response.statusText})`;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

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

export function createReport(payload: CreateReportPayload): Promise<Report> {
  return requestJson<Report>('/api/reports', {
    method: 'POST',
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
