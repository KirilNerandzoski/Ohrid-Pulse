export type Season = 'Winter' | 'Summer' | 'All';
export type ActiveSeason = 'Winter' | 'Summer';
export type RouteDirection = 'outbound' | 'return';

export type ReportType = 'Issue' | 'Outage' | 'BusDelay';
export type ReportStatus = 'Open' | 'InProgress' | 'Resolved';

export type TabId = 'home' | 'transit' | 'map';
export type AuthMode = 'login' | 'register';
export type UserRole = 'Resident' | 'SuperAdmin';

export interface User {
  id: number;
  displayName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: User;
}

export interface RegisterPayload {
  displayName: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface BusRoute {
  id: number;
  origin: string;
  destination: string;
  operator: string | null;
  season: Season;
  departureTimes: string[];
  nextDeparture: string | null;
  minutesUntilNext: number | null;
  isTomorrow: boolean;
}

export interface RouteSummary {
  id: number;
  origin: string;
  destination: string;
  operator: string | null;
  season: Season;
}

export interface Report {
  id: number;
  reportType: ReportType;
  category: string;
  title: string;
  description: string | null;
  lat: number | null;
  lng: number | null;
  routeId: number | null;
  route: RouteSummary | null;
  photoUrl: string | null;
  status: ReportStatus;
  confirmations: number;
  commentCount?: number;
  authorId?: number | null;
  authorName?: string | null;
  createdAt: string;
}

export interface ReportComment {
  id: number;
  reportId: number;
  authorId: number | null;
  authorName: string;
  authorRole: UserRole;
  body: string;
  createdAt: string;
}

export interface CreateReportPayload {
  reportType: ReportType;
  category: string;
  title: string;
  description?: string | null;
  lat?: number | null;
  lng?: number | null;
  routeId?: number | null;
  photoUrl?: string | null;
}

export interface UpdateReportPayload {
  category: string;
  title: string;
  description?: string | null;
  photoUrl?: string | null;
}

export interface UpdateReportStatusPayload {
  status: ReportStatus;
}
