import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { ActiveSeason, BusRoute, Report } from '../types';

const SKOPJE_TZ = 'Europe/Skopje';

/** Bus delay banners stay active on timetables for 120 minutes, then auto-expire while staying in history. */
export const BUS_DELAY_TTL_MS = 120 * 60_000;

export function getCurrentSkopjeSeason(date = new Date()): ActiveSeason {
  try {
    const monthStr = new Intl.DateTimeFormat('en-US', {
      timeZone: SKOPJE_TZ,
      month: 'numeric',
    }).format(date);
    const month = Number(monthStr);
    return month >= 5 && month <= 9 ? 'Summer' : 'Winter';
  } catch {
    const month = date.getMonth() + 1;
    return month >= 5 && month <= 9 ? 'Summer' : 'Winter';
  }
}

export function isSundayInSkopje(date = new Date()): boolean {
  try {
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: SKOPJE_TZ,
      weekday: 'short',
    }).format(date);
    return weekday === 'Sun';
  } catch {
    return date.getDay() === 0;
  }
}

export function formatSkopjeClock(date = new Date()): { time: string; tzLabel: string } {
  try {
    const time = new Intl.DateTimeFormat('en-GB', {
      timeZone: SKOPJE_TZ,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);

    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: SKOPJE_TZ,
      timeZoneName: 'short',
    }).formatToParts(date);

    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'CET';
    const tzLabel = tzPart.includes('+2') || tzPart === 'CEST' ? 'CEST' : 'CET';

    return { time, tzLabel };
  } catch {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return { time: `${hours}:${minutes}`, tzLabel: 'CET' };
  }
}

export function getSkopjeCurrentHHMM(date = new Date()): string {
  return formatSkopjeClock(date).time;
}

export function toMinutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function computeLiveNextDeparture(
  departureTimes: string[],
  currentHHMM: string,
): { nextDeparture: string | null; minutesUntilNext: number | null; isTomorrow: boolean } {
  if (departureTimes.length === 0) {
    return { nextDeparture: null, minutesUntilNext: null, isTomorrow: false };
  }

  const nowMinutes = toMinutesOfDay(currentHHMM);
  const sorted = [...departureTimes].sort();
  const nextToday = sorted.find((t) => toMinutesOfDay(t) >= nowMinutes);

  if (nextToday) {
    return {
      nextDeparture: nextToday,
      minutesUntilNext: Math.max(0, toMinutesOfDay(nextToday) - nowMinutes),
      isTomorrow: false,
    };
  }

  const firstTomorrow = sorted[0];
  return {
    nextDeparture: firstTomorrow,
    minutesUntilNext: 24 * 60 - nowMinutes + toMinutesOfDay(firstTomorrow),
    isTomorrow: true,
  };
}

export interface DeparturePeriods {
  morning: string[];
  midday: string[];
  evening: string[];
}

export function chunkDeparturesByPeriod(departureTimes: string[]): DeparturePeriods {
  const morning: string[] = [];
  const midday: string[] = [];
  const evening: string[] = [];

  for (const t of departureTimes) {
    const hour = Number(t.split(':')[0]);
    if (hour < 12) {
      morning.push(t);
    } else if (hour < 18) {
      midday.push(t);
    } else {
      evening.push(t);
    }
  }

  return { morning, midday, evening };
}

/**
 * Returns true if a BusDelay report is unresolved AND within the 2-hour active TTL window.
 */
export function isActiveBusDelay(report: Report, nowMs = Date.now()): boolean {
  if (report.reportType !== 'BusDelay' || report.status === 'Resolved') {
    return false;
  }
  const created = new Date(report.createdAt).getTime();
  if (Number.isNaN(created)) return true;
  return nowMs - created <= BUS_DELAY_TTL_MS;
}

/**
 * Matches active (non-expired) BusDelay reports to a route consistently across Home and Transit
 * (matching exact routeId OR same origin→destination across Winter/Summer schedules).
 */
export function findActiveDelaysForRoute(
  route: Pick<BusRoute, 'id' | 'origin' | 'destination'>,
  reports: Report[],
  nowMs = Date.now(),
): Report[] {
  const targetOrigin = route.origin.trim().toLowerCase();
  const targetDest = route.destination.trim().toLowerCase();

  return reports.filter((r) => {
    if (!isActiveBusDelay(r, nowMs)) return false;
    if (r.routeId === route.id) return true;
    if (r.route) {
      return (
        r.route.origin.trim().toLowerCase() === targetOrigin &&
        r.route.destination.trim().toLowerCase() === targetDest
      );
    }
    return false;
  });
}

/**
 * Builds a concise, never-cut-off delay summary (e.g. "+15 min delay" or "Cancelled")
 * so compact rows on Home always show the actionable number first.
 */
export function formatConciseDelay(report: Report, lang: Language): string {
  if (report.category.toLowerCase() === 'cancelledbus') {
    return lang === 'mk' ? 'Откажан автобус' : 'Bus cancelled';
  }
  const minuteMatch = report.title.match(/(\+?\d+)\s*(?:min|мин)/i);
  if (minuteMatch) {
    const num = minuteMatch[1].replace(/^\+/, '');
    return lang === 'mk' ? `Доцни +${num} мин` : `Delayed +${num} min`;
  }
  return report.title;
}

export function formatCountdown(
  minutesUntilNext: number | null,
  isTomorrow: boolean,
  lang: Language = 'en',
): string {
  const t = TRANSLATIONS[lang];
  if (minutesUntilNext === null) {
    return t.noDepartures;
  }
  if (minutesUntilNext <= 0) {
    return t.departingNow;
  }
  if (minutesUntilNext < 60) {
    return lang === 'mk' ? `за ${minutesUntilNext} мин` : `in ${minutesUntilNext} min`;
  }
  const hours = Math.floor(minutesUntilNext / 60);
  const mins = minutesUntilNext % 60;
  const duration =
    lang === 'mk'
      ? mins > 0
        ? `${hours}ч ${mins}м`
        : `${hours}ч`
      : mins > 0
        ? `${hours}h ${mins}m`
        : `${hours}h`;

  if (isTomorrow) {
    return `${t.tomorrowPrefix} · ${duration}`;
  }
  return lang === 'mk' ? `за ${duration}` : `in ${duration}`;
}

export function formatRelativeTime(isoString: string, lang: Language = 'en'): string {
  const created = new Date(isoString).getTime();
  if (Number.isNaN(created)) return '';

  const diffSeconds = Math.max(0, Math.floor((Date.now() - created) / 1000));
  if (diffSeconds < 60) return TRANSLATIONS[lang].justNow;

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return lang === 'mk' ? `пред ${diffMinutes} мин` : `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return lang === 'mk' ? `пред ${diffHours} ч` : `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return lang === 'mk' ? `пред ${diffDays} д` : `${diffDays}d ago`;
  }

  return new Intl.DateTimeFormat(lang === 'mk' ? 'mk-MK' : 'en-GB', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(created));
}
