import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bus,
  ChevronDown,
  ChevronUp,
  Clock,
  Search,
  Snowflake,
  Star,
  Sun,
} from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { ActiveSeason, BusRoute, Report } from '../types';
import {
  chunkDeparturesByPeriod,
  computeLiveNextDeparture,
  formatCountdown,
  formatRelativeTime,
} from '../utils/time';

interface TransitViewProps {
  season: ActiveSeason;
  onSeasonChange: (season: ActiveSeason) => void;
  routes: BusRoute[];
  reports: Report[];
  loading: boolean;
  clockTime: string;
  lang: Language;
  focusedRouteId: number | null;
  onClearFocusedRoute: () => void;
  onReportDelay: (route: BusRoute) => void;
  onInspectDelayReport: (report: Report) => void;
}

const FAVORITES_STORAGE_KEY = 'ohrid-pulse:favorite-destinations';

function readFavoriteDestinations(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function TransitView({
  season,
  onSeasonChange,
  routes,
  reports,
  loading,
  clockTime,
  lang,
  focusedRouteId,
  onClearFocusedRoute,
  onReportDelay,
  onInspectDelayReport,
}: TransitViewProps) {
  const t = TRANSLATIONS[lang];
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>(() => readFavoriteDestinations());
  const routeRefs = useRef<Record<number, HTMLElement | null>>({});

  useEffect(() => {
    if (!focusedRouteId) return;
    setExpandedIds((prev) => ({ ...prev, [focusedRouteId]: true }));
    const timeoutId = window.setTimeout(() => {
      routeRefs.current[focusedRouteId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      onClearFocusedRoute();
    }, 100);
    return () => window.clearTimeout(timeoutId);
  }, [focusedRouteId, onClearFocusedRoute]);

  const toggleFavorite = (destination: string) => {
    setFavorites((prev) => {
      const next = prev.includes(destination)
        ? prev.filter((d) => d !== destination)
        : [...prev, destination];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const activeDelayByRoute = useMemo(() => {
    const byId = new Map<number, Report>();
    const byDest = new Map<string, Report>();
    for (const r of reports) {
      if (r.reportType === 'BusDelay' && r.status !== 'Resolved') {
        if (r.routeId !== null && !byId.has(r.routeId)) {
          byId.set(r.routeId, r);
        }
        if (r.route?.destination && !byDest.has(r.route.destination.toLowerCase())) {
          byDest.set(r.route.destination.toLowerCase(), r);
        }
      }
    }
    return { byId, byDest };
  }, [reports]);

  const visibleRoutes = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return routes
      .filter((r) => {
        if (!normalizedQuery) return true;
        return (
          r.destination.toLowerCase().includes(normalizedQuery) ||
          r.origin.toLowerCase().includes(normalizedQuery) ||
          (r.operator?.toLowerCase().includes(normalizedQuery) ?? false)
        );
      })
      .map((route) => {
        const live = computeLiveNextDeparture(route.departureTimes, clockTime);
        return {
          ...route,
          nextDeparture: live.nextDeparture ?? route.nextDeparture,
          minutesUntilNext: live.minutesUntilNext ?? route.minutesUntilNext,
          isTomorrow: live.nextDeparture ? live.isTomorrow : route.isTomorrow,
        };
      })
      .sort((a, b) => {
        const aFav = favorites.includes(a.destination) ? 0 : 1;
        const bFav = favorites.includes(b.destination) ? 0 : 1;
        if (aFav !== bFav) return aFav - bFav;
        return (a.minutesUntilNext ?? 9999) - (b.minutesUntilNext ?? 9999);
      });
  }, [routes, query, clockTime, favorites]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-5 pb-12 pt-7 sm:px-8 lg:px-14 lg:py-11">
      {/* Editorial Title + Season Toggle */}
      <div className="flex flex-col gap-4 border-b border-pearl-300 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-[34px] font-normal leading-[1.06] tracking-[-0.02em] text-velvet-900 sm:text-[42px]">
            {t.transitTitle}
          </h1>
          <p className="mt-1.5 text-sm text-ink-600">{t.transitSubtitle}</p>
        </div>

        <div
          role="group"
          aria-label="Bus schedule season"
          className="inline-grid grid-cols-2 self-start rounded border border-pearl-400 bg-pearl-200/70 p-0.5 sm:self-auto"
        >
          <button
            type="button"
            onClick={() => onSeasonChange('Winter')}
            aria-pressed={season === 'Winter'}
            className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded px-4 text-xs font-semibold transition-colors ${
              season === 'Winter'
                ? 'bg-velvet-900 text-white'
                : 'text-ink-700 hover:text-velvet-900'
            }`}
          >
            <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
            {t.winter}
          </button>
          <button
            type="button"
            onClick={() => onSeasonChange('Summer')}
            aria-pressed={season === 'Summer'}
            className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded px-4 text-xs font-semibold transition-colors ${
              season === 'Summer'
                ? 'bg-velvet-900 text-brass-300'
                : 'text-ink-700 hover:text-velvet-900'
            }`}
          >
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            {t.summer}
          </button>
        </div>
      </div>

      {/* Destination Filter */}
      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.filterRoutesPlaceholder}
          aria-label={t.filterRoutesPlaceholder}
          className="min-h-[44px] w-full rounded border border-pearl-400 bg-white pl-10 pr-4 text-sm text-velvet-900 placeholder:text-ink-500 focus:border-velvet-900 focus:outline-none"
        />
      </div>

      {/* Unboxed Editorial Timetable Rows */}
      {loading ? (
        <div className="divide-y divide-pearl-300 border-y border-pearl-300">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-32 animate-pulse py-6">
              <div className="h-6 w-48 rounded bg-pearl-200" />
              <div className="mt-2 h-4 w-36 rounded bg-pearl-200/70" />
            </div>
          ))}
        </div>
      ) : visibleRoutes.length === 0 ? (
        <div className="border-y border-pearl-300 py-10 text-center">
          <Bus className="mx-auto h-7 w-7 text-ink-500" aria-hidden="true" />
          <p className="mt-2 font-serif text-lg text-velvet-900">{t.noRoutesFound}</p>
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-3 min-h-[44px] rounded border border-pearl-400 bg-white px-4 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/60"
            >
              {t.clearFilter}
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-pearl-300 border-y border-pearl-300">
          {visibleRoutes.map((route) => {
            const isExpanded = Boolean(expandedIds[route.id]);
            const isFavorite = favorites.includes(route.destination);
            const isSoon =
              !route.isTomorrow &&
              route.minutesUntilNext !== null &&
              route.minutesUntilNext <= 20;
            const activeDelay =
              activeDelayByRoute.byId.get(route.id) ??
              activeDelayByRoute.byDest.get(route.destination.toLowerCase()) ??
              null;
            const periods = chunkDeparturesByPeriod(route.departureTimes);

            return (
              <article
                key={route.id}
                ref={(el) => {
                  routeRefs.current[route.id] = el;
                }}
                className="py-5 sm:py-6"
              >
                <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
                  <div className="flex items-start gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(route.destination)}
                      aria-label={isFavorite ? t.unpinFavorite : t.pinFavorite}
                      aria-pressed={isFavorite}
                      className={`-ml-2 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded transition-colors hover:bg-pearl-200/70 ${
                        isFavorite ? 'text-brass-600' : 'text-ink-500'
                      }`}
                    >
                      <Star
                        className="h-4 w-4"
                        fill={isFavorite ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    </button>

                    <div className="min-w-0">
                      <h2 className="flex flex-wrap items-center gap-1.5 font-serif text-[22px] font-medium leading-snug text-velvet-900">
                        <span>{route.origin}</span>
                        <ArrowRight className="h-4 w-4 text-brass-600" aria-hidden="true" />
                        <span>{route.destination}</span>
                      </h2>
                      <p className="mt-0.5 text-xs text-ink-600">
                        {route.operator || 'Ohrid Local Line'} ·{' '}
                        {t.dailyDepartures(route.departureTimes.length)}
                      </p>
                    </div>
                  </div>

                  {/* Next Departure Block */}
                  <div className="flex items-baseline justify-between gap-3 rounded bg-pearl-200/60 px-3 py-2 sm:flex-col sm:items-end sm:bg-transparent sm:p-0">
                    <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-brass-700">
                      {t.nextBus}
                    </span>
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-serif text-[34px] font-normal leading-none text-velvet-900 tabular-nums">
                        {route.nextDeparture ?? '--:--'}
                      </span>
                      <span
                        className={`rounded px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${
                          isSoon
                            ? 'bg-pine-50 text-pine-700'
                            : 'bg-pearl-200 text-velvet-900'
                        }`}
                      >
                        {formatCountdown(route.minutesUntilNext, route.isTomorrow, lang)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Inline Active Bus Delay Ribbon */}
                {activeDelay && (
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded border border-garnet-200 bg-garnet-50 px-3.5 py-2 text-xs text-garnet-800">
                    <div className="flex min-w-0 items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-garnet-700" aria-hidden="true" />
                      <span className="font-semibold">{activeDelay.title}</span>
                      <span className="font-mono text-[11px] text-garnet-700">
                        {formatRelativeTime(activeDelay.createdAt, lang)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectDelayReport(activeDelay)}
                      className="min-h-[44px] px-2 font-bold uppercase tracking-[0.06em] text-garnet-700 underline hover:text-garnet-800"
                    >
                      {t.viewDelayDetails}
                    </button>
                  </div>
                )}

                {/* Action Row */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleExpand(route.id)}
                    aria-expanded={isExpanded}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-pearl-400 bg-white px-3.5 text-xs font-semibold text-velvet-900 transition-colors hover:bg-pearl-200/70"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-4 w-4 text-brass-700" aria-hidden="true" />
                        {t.hideSchedule}
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4 text-brass-700" aria-hidden="true" />
                        {t.showAllTimes(route.departureTimes.length)}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onReportDelay(route)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-pearl-400 bg-transparent px-3.5 text-xs font-semibold text-velvet-900 transition-colors hover:bg-pearl-200/70"
                  >
                    <AlertCircle className="h-3.5 w-3.5 text-ink-600" aria-hidden="true" />
                    {t.reportDelay}
                  </button>
                </div>

                {/* Chunked Morning / Midday / Evening Timetable */}
                {isExpanded && (
                  <div className="mt-4 space-y-3 rounded border border-pearl-300 bg-white p-4">
                    {(
                      [
                        { label: t.morning, items: periods.morning },
                        { label: t.midday, items: periods.midday },
                        { label: t.evening, items: periods.evening },
                      ] as const
                    )
                      .filter((group) => group.items.length > 0)
                      .map((group) => (
                        <div
                          key={group.label}
                          className="grid gap-1.5 sm:grid-cols-[92px_1fr] sm:items-baseline"
                        >
                          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-brass-700">
                            {group.label}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {group.items.map((timeStr) => {
                              const isNext = timeStr === route.nextDeparture;
                              const hasPassedToday = !route.isTomorrow && timeStr < clockTime;

                              return (
                                <span
                                  key={timeStr}
                                  className={`inline-flex items-center rounded px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${
                                    isNext
                                      ? 'bg-velvet-900 text-brass-300'
                                      : hasPassedToday
                                        ? 'bg-pearl-100 text-ink-500 line-through decoration-ink-500/70'
                                        : 'border border-pearl-300 bg-pearl-50 text-velvet-900'
                                  }`}
                                >
                                  {timeStr}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
