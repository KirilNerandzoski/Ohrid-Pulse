export type Season = 'Winter' | 'Summer' | 'All';
export type ActiveSeason = 'Winter' | 'Summer';
export type RouteDirection = 'outbound' | 'return';

export type ReportType = 'Issue' | 'Outage' | 'BusDelay';
export type ReportStatus = 'Open' | 'InProgress' | 'Resolved';

export type TabId = 'home' | 'transit' | 'map';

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

export interface UpdateReportStatusPayload {
  status: ReportStatus;
}
