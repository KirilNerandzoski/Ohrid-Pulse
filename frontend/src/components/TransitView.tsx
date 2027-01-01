import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  Bus,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  Search,
  Share2,
  Snowflake,
  Star,
  Sun,
} from 'lucide-react';
import { localizeSeedReport } from '../data/previewSeed';
import {
  getCorridorMeta,
  isOutboundFromOhrid,
  localizeOperatorName,
  localizePlaceName,
  matchesRouteQuery,
} from '../i18n/ohridData';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { ActiveSeason, BusRoute, Report, RouteDirection } from '../types';
import {
  chunkDeparturesByPeriod,
  computeLiveNextDeparture,
  findActiveDelaysForRoute,
  formatCountdown,
  formatRelativeTime,
  isSundayInSkopje,
} from '../utils/time';

interface TransitViewProps {
  season: ActiveSeason;
  onSeasonChange: (season: ActiveSeason) => void;
  routes: BusRoute[];
  reports: Report[];
  loading: boolean;
  isPreviewMode: boolean;
  clockTime: string;
  lang: Language;
  focusedRouteId: number | null;
  onClearFocusedRoute: () => void;
  onReportDelay: (route: BusRoute) => void;
  onShareRoute: (route: BusRoute) => void;
  onInspectDelayReport: (report: Report) => void;
}

const FAVORITES_STORAGE_KEY = 'ohrid-pulse:favorite-destinations';

function readFavoriteCorridors(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function getCorridorKey(route: Pick<BusRoute, 'origin' | 'destination'>): string {
  return isOutboundFromOhrid(route) ? route.destination : route.origin;
}

export function TransitView({
  season,
  onSeasonChange,
  routes,
  reports,
  loading,
  isPreviewMode,
  clockTime,
  lang,
  focusedRouteId,
  onClearFocusedRoute,
  onReportDelay,
  onShareRoute,
  onInspectDelayReport,
}: TransitViewProps) {
  const t = TRANSLATIONS[lang];
  const [direction, setDirection] = useState<RouteDirection>('outbound');
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>(() => readFavoriteCorridors());
  const routeRefs = useRef<Record<number, HTMLElement | null>>({});

  const hasReturnRoutes = useMemo(
    () => routes.some((r) => !isOutboundFromOhrid(r)),
    [routes],
  );

  const localizedReports = useMemo(
    () => reports.map((r) => localizeSeedReport(r, lang, isPreviewMode)),
    [reports, lang, isPreviewMode],
  );

  const isSunday = isSundayInSkopje();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Desktop `/` shortcut focuses the bilingual corridor search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (document.activeElement?.tagName ?? '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Live Transit Delay Digest: collect active delays across current routes
  const activeDelayEntries = useMemo(() => {
    const entries: { route: BusRoute; delay: Report }[] = [];
    for (const r of routes) {
      const delays = findActiveDelaysForRoute(r, localizedReports);
      if (delays.length > 0) {
        entries.push({ route: r, delay: delays[0] });
      }
    }
    return entries;
  }, [routes, localizedReports]);

  const jumpToDelayedRoute = (route: BusRoute) => {
    setDirection(isOutboundFromOhrid(route) ? 'outbound' : 'return');
    setQuery('');
    setExpandedIds((prev) => ({ ...prev, [route.id]: true }));
    window.setTimeout(() => {
      routeRefs.current[route.id]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 80);
  };

  useEffect(() => {
    if (!focusedRouteId) return;
    const match = routes.find((r) => r.id === focusedRouteId);
    if (match) {
      setDirection(isOutboundFromOhrid(match) ? 'outbound' : 'return');
    }
    setExpandedIds((prev) => ({ ...prev, [focusedRouteId]: true }));
    const timeoutId = window.setTimeout(() => {
      routeRefs.current[focusedRouteId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      onClearFocusedRoute();
    }, 120);
    return () => window.clearTimeout(timeoutId);
  }, [focusedRouteId, routes, onClearFocusedRoute]);

  const toggleFavorite = (corridorKey: string) => {
    setFavorites((prev) => {
      const next = prev.includes(corridorKey)
        ? prev.filter((d) => d !== corridorKey)
        : [...prev, corridorKey];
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

  const visibleRoutes = useMemo(() => {
    return routes
      .filter((r) => {
        if (hasReturnRoutes) {
          const outbound = isOutboundFromOhrid(r);
          if (direction === 'outbound' && !outbound) return false;
          if (direction === 'return' && outbound) return false;
        }
        return matchesRouteQuery(r, query);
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
        const aFav = favorites.includes(getCorridorKey(a)) ? 0 : 1;
        const bFav = favorites.includes(getCorridorKey(b)) ? 0 : 1;
        if (aFav !== bFav) return aFav - bFav;
        return (a.minutesUntilNext ?? 9999) - (b.minutesUntilNext ?? 9999);
      });
  }, [routes, hasReturnRoutes, direction, query, clockTime, favorites]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pb-12 pt-6 sm:px-8 lg:px-12 lg:py-9">
      {/* Editorial Title + Season & Direction Controls */}
      <div className="flex flex-col gap-4 border-b border-pearl-300 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-serif text-[32px] font-normal leading-[1.06] tracking-[-0.02em] text-velvet-900 sm:text-[42px]">
              {t.transitTitle}
            </h1>
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded border border-pearl-400 bg-pearl-50 px-2 py-1 font-mono text-[11px] font-semibold text-velvet-900 tabular-nums sm:hidden"
              title={t.ohridTime}
            >
              <Clock className="h-3 w-3 text-brass-700" aria-hidden="true" />
              {clockTime}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-ink-600">{t.transitSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Bidirectional Toggle (From Ohrid / To Ohrid) */}
          {hasReturnRoutes && (
            <div
              role="group"
              aria-label={t.directionAria}
              className="inline-grid grid-cols-2 rounded border border-pearl-400 bg-pearl-200/70 p-0.5"
            >
              <button
                type="button"
                onClick={() => setDirection('outbound')}
                aria-pressed={direction === 'outbound'}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded px-3 text-xs font-semibold transition-colors ${
                  direction === 'outbound'
                    ? 'bg-velvet-900 text-white'
                    : 'text-ink-700 hover:text-velvet-900'
                }`}
              >
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                {t.directionOutbound}
              </button>
              <button
                type="button"
                onClick={() => setDirection('return')}
                aria-pressed={direction === 'return'}
                className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded px-3 text-xs font-semibold transition-colors ${
                  direction === 'return'
                    ? 'bg-velvet-900 text-white'
                    : 'text-ink-700 hover:text-velvet-900'
                }`}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                {t.directionReturn}
              </button>
            </div>
          )}

          {/* Winter / Summer Toggle */}
          <div
            role="group"
            aria-label={t.seasonAria}
            className="inline-grid grid-cols-2 rounded border border-pearl-400 bg-pearl-200/70 p-0.5"
          >
            <button
              type="button"
              onClick={() => onSeasonChange('Winter')}
              aria-pressed={season === 'Winter'}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded px-3.5 text-xs font-semibold transition-colors ${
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
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded px-3.5 text-xs font-semibold transition-colors ${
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
      </div>

      {/* Live Transit Delay Digest Strip */}
      {!loading && activeDelayEntries.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-cobalt-200 bg-cobalt-50 px-4 py-2.5 text-xs text-cobalt-800">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-[0.06em]">
              <span className="h-2 w-2 rounded-[2px] bg-cobalt-700" aria-hidden="true" />
              {t.delayDigestCount(activeDelayEntries.length)}
            </span>
            <span className="text-cobalt-800/90">
              · {localizePlaceName(activeDelayEntries[0].route.origin, lang)} →{' '}
              {localizePlaceName(activeDelayEntries[0].route.destination, lang)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => jumpToDelayedRoute(activeDelayEntries[0].route)}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1 font-bold text-cobalt-800 underline decoration-cobalt-700/60 underline-offset-4 hover:text-velvet-900"
          >
            <span>{t.jumpToRoute}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Bilingual Destination / Stop Search (matches Latin & Cyrillic) */}
      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500"
          aria-hidden="true"
        />
        <input
          ref={searchInputRef}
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
            const corridorKey = getCorridorKey(route);
            const isFavorite = favorites.includes(corridorKey);
            const isSoon =
              !route.isTomorrow &&
              route.minutesUntilNext !== null &&
              route.minutesUntilNext <= 20;
            const activeDelays = findActiveDelaysForRoute(route, localizedReports);
            const activeDelay = activeDelays[0] ?? null;
            const isCancelled = activeDelay?.category.toLowerCase() === 'cancelledbus';
            const corridorMeta = getCorridorMeta(route);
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
                      onClick={() => toggleFavorite(corridorKey)}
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
                        <span>{localizePlaceName(route.origin, lang)}</span>
                        <ArrowRight className="h-4 w-4 text-brass-600" aria-hidden="true" />
                        <span>{localizePlaceName(route.destination, lang)}</span>
                      </h2>
                      <p className="mt-0.5 text-xs text-ink-600">
                        {localizeOperatorName(route.operator, lang)} ·{' '}
                        {t.dailyDepartures(route.departureTimes.length)}
                        {corridorMeta ? ` · ${t.estDuration(corridorMeta.durationMinutes)}` : ''}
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

                {/* Inline Active Bus Delay Ribbon — Unified Cobalt (Garnet strictly for Cancelled) */}
                {activeDelay && (
                  <div
                    className={`mt-3.5 flex flex-col gap-2 rounded border px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between ${
                      isCancelled
                        ? 'border-garnet-200 bg-garnet-50 text-garnet-800'
                        : 'border-cobalt-200 bg-cobalt-50 text-cobalt-800'
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-2 sm:items-center">
                      <Clock
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 sm:mt-0 ${
                          isCancelled ? 'text-garnet-700' : 'text-cobalt-700'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 font-semibold">
                        {activeDelay.title}
                        <span
                          className={`ml-2 whitespace-nowrap font-mono text-[11px] font-medium ${
                            isCancelled ? 'text-garnet-700' : 'text-cobalt-700'
                          }`}
                        >
                          {formatRelativeTime(activeDelay.createdAt, lang)}
                        </span>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onInspectDelayReport(activeDelay)}
                      className={`inline-flex min-h-[40px] shrink-0 items-center self-start px-1 font-bold uppercase tracking-[0.06em] underline sm:self-auto ${
                        isCancelled
                          ? 'text-garnet-700 hover:text-garnet-800'
                          : 'text-cobalt-700 hover:text-cobalt-800'
                      }`}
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

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onShareRoute(route)}
                      aria-label={`${t.shareLabel}: ${localizePlaceName(route.origin, lang)} → ${localizePlaceName(route.destination, lang)}`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded border border-pearl-400 bg-transparent text-ink-700 transition-colors hover:bg-pearl-200/70 hover:text-velvet-900"
                    >
                      <Share2 className="h-4 w-4" aria-hidden="true" />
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
                </div>

                {/* Expanded Chunked Schedule + Key Intermediate Stops + Sunday Notice */}
                {isExpanded && (
                  <div className="mt-4 space-y-4 rounded border border-pearl-300 bg-white p-4">
                    <div className="space-y-3">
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
                                    {isNext && (
                                      <span className="sr-only"> ({t.nextBusSr})</span>
                                    )}
                                    {!isNext && hasPassedToday && (
                                      <span className="sr-only"> ({t.departedSr})</span>
                                    )}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                    </div>

                    {/* Key Stops & Sunday/Holiday Frequency Note */}
                    {corridorMeta && (
                      <div className="space-y-2 border-t border-pearl-300 pt-3 text-xs text-ink-600">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 font-bold uppercase tracking-[0.08em] text-brass-700">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            {t.keyStopsLabel}:
                          </span>
                          <span>
                            {(lang === 'mk' ? corridorMeta.stopsMk : corridorMeta.stopsEn).join(
                              ' → ',
                            )}
                          </span>
                        </div>
                        <p
                          className={`flex items-start gap-1.5 ${
                            isSunday ? 'font-semibold text-ochre-700' : 'text-ink-600'
                          }`}
                        >
                          <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {lang === 'mk' ? corridorMeta.sundayNoteMk : corridorMeta.sundayNoteEn}
                          </span>
                        </p>
                      </div>
                    )}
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
