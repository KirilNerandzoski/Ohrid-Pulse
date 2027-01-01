import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  MessageSquare,
  PhoneCall,
  Plus,
  Share2,
  ThumbsUp,
  X,
} from 'lucide-react';
import { localizeSeedReport } from '../data/previewSeed';
import {
  isOutboundFromOhrid,
  localizeOperatorName,
  localizePlaceName,
} from '../i18n/ohridData';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { ActiveSeason, BusRoute, Report } from '../types';
import {
  computeLiveNextDeparture,
  findActiveDelaysForRoute,
  formatConciseDelay,
  formatCountdown,
  formatRelativeTime,
} from '../utils/time';
import { CategoryBadge } from './CategoryBadge';
import { StatusBadge } from './StatusBadge';

interface HomeViewProps {
  routes: BusRoute[];
  routesLoading: boolean;
  reports: Report[];
  reportsLoading: boolean;
  confirmedIds: number[];
  activeSeason: ActiveSeason;
  isPreviewMode: boolean;
  clockTime: string;
  lang: Language;
  dismissedOutageIds: number[];
  onDismissOutage: (id: number) => void;
  onRestoreOutages: () => void;
  onConfirmReport: (id: number) => Promise<void>;
  onShareReport: (report: Report) => void;
  onGoToTransit: () => void;
  onSelectRoute: (routeId: number) => void;
  onGoToMap: () => void;
  onOpenReportOnMap: (report: Report) => void;
  onOpenNewReport: () => void;
}

export function HomeView({
  routes,
  routesLoading,
  reports,
  reportsLoading,
  confirmedIds,
  activeSeason,
  isPreviewMode,
  clockTime,
  lang,
  dismissedOutageIds,
  onDismissOutage,
  onRestoreOutages,
  onConfirmReport,
  onShareReport,
  onGoToTransit,
  onSelectRoute,
  onGoToMap,
  onOpenReportOnMap,
  onOpenNewReport,
}: HomeViewProps) {
  const t = TRANSLATIONS[lang];
  const [outageIndex, setOutageIndex] = useState(0);

  const localizedReports = useMemo(
    () => reports.map((r) => localizeSeedReport(r, lang, isPreviewMode)),
    [reports, lang, isPreviewMode],
  );

  const allActiveOutages = useMemo(
    () =>
      localizedReports.filter(
        (r) => r.reportType === 'Outage' && r.status !== 'Resolved',
      ),
    [localizedReports],
  );

  const visibleOutages = useMemo(
    () => allActiveOutages.filter((r) => !dismissedOutageIds.includes(r.id)),
    [allActiveOutages, dismissedOutageIds],
  );

  const hiddenOutageCount = allActiveOutages.length - visibleOutages.length;
  const currentOutage =
    visibleOutages.length > 0 ? visibleOutages[outageIndex % visibleOutages.length] : null;

  // Show outbound departures leaving Ohrid on "Right Now"
  const nextDepartures = useMemo(() => {
    const outbound = routes.filter((r) => isOutboundFromOhrid(r));
    const source = outbound.length > 0 ? outbound : routes;
    return source
      .map((route) => {
        const live = computeLiveNextDeparture(route.departureTimes, clockTime);
        return {
          ...route,
          nextDeparture: live.nextDeparture ?? route.nextDeparture,
          minutesUntilNext: live.minutesUntilNext ?? route.minutesUntilNext,
          isTomorrow: live.nextDeparture ? live.isTomorrow : route.isTomorrow,
        };
      })
      .filter((r) => r.nextDeparture !== null)
      .sort((a, b) => (a.minutesUntilNext ?? 9999) - (b.minutesUntilNext ?? 9999))
      .slice(0, 4);
  }, [routes, clockTime]);

  const recentReports = useMemo(() => {
    const list = currentOutage
      ? localizedReports.filter((r) => r.id !== currentOutage.id)
      : localizedReports;
    return list.slice(0, 4);
  }, [localizedReports, currentOutage]);

  const subtitle = isPreviewMode
    ? activeSeason === 'Summer'
      ? t.homeSubtitleSummerSample
      : t.homeSubtitleWinterSample
    : activeSeason === 'Summer'
      ? t.homeSubtitleSummer
      : t.homeSubtitleWinter;

  const isCurrentOutageConfirmed = currentOutage
    ? confirmedIds.includes(currentOutage.id)
    : false;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-5 sm:px-8 lg:px-12 lg:py-8">
      {/* Editorial Hero Row */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-pearl-300 pb-4 lg:pb-5">
        <div className="min-w-0">
          <h1 className="font-serif text-[30px] font-normal leading-[1.06] tracking-[-0.02em] text-velvet-900 sm:text-[42px]">
            {t.homeTitle}
          </h1>
          <p className="mt-1 text-[13px] text-ink-600 sm:text-sm">{subtitle}</p>
        </div>

        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="border-b border-brass-500 pb-0.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-brass-700 sm:text-xs">
              {activeSeason === 'Summer' ? t.seasonWindowSummer : t.seasonWindowWinter}
            </span>
            <span
              className="inline-flex items-center gap-1 rounded border border-pearl-400 bg-pearl-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-velvet-900 tabular-nums sm:hidden"
              title={t.ohridTime}
            >
              <Clock className="h-3 w-3 text-brass-700" aria-hidden="true" />
              {clockTime}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenNewReport}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded bg-velvet-900 px-3.5 text-xs font-bold uppercase tracking-[0.07em] text-pearl-100 transition-colors hover:bg-velvet-800 lg:hidden"
          >
            <Plus className="h-4 w-4 text-brass-400" strokeWidth={2.4} aria-hidden="true" />
            {t.newReportCta}
          </button>
        </div>
      </div>

      {/* Compact Single-Row Outage Bulletin */}
      {currentOutage ? (
        <section
          aria-label={t.outageAlertSingular}
          className="relative mt-4 rounded border border-garnet-200 bg-garnet-50 px-4 py-3 sm:mt-5 sm:px-5 sm:py-3.5"
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="min-w-0 flex-1 pr-9 sm:pr-0">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="font-serif text-[18px] font-medium leading-snug text-garnet-800 sm:text-[20px]">
                  {currentOutage.title}
                </h2>
                <span className="font-mono text-xs text-garnet-700">
                  {formatRelativeTime(currentOutage.createdAt, lang)}
                </span>
              </div>

              {currentOutage.description && (
                <p className="mt-1 line-clamp-2 max-w-2xl text-xs leading-relaxed text-garnet-body sm:text-[13px]">
                  {currentOutage.description}
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void onConfirmReport(currentOutage.id)}
                  disabled={isCurrentOutageConfirmed}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors ${
                    isCurrentOutageConfirmed
                      ? 'border-garnet-200 bg-white/60 text-garnet-800'
                      : 'border-garnet-200 bg-white text-garnet-800 hover:bg-garnet-200/30'
                  }`}
                >
                  {isCurrentOutageConfirmed ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {isCurrentOutageConfirmed ? t.confirmedActive : t.confirmStillActive}
                  </span>
                  <span className="font-mono tabular-nums">
                    ({currentOutage.confirmations || 1})
                  </span>
                </button>

                {(currentOutage.category === 'Water' || currentOutage.category === 'Power') && (
                  <a
                    href={
                      currentOutage.category === 'Water'
                        ? 'tel:+38946250122'
                        : 'tel:+38923205000'
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded border border-garnet-200 bg-white px-2.5 text-xs font-semibold text-garnet-800 transition-colors hover:bg-garnet-200/30"
                  >
                    <PhoneCall className="h-3.5 w-3.5 text-garnet-700" aria-hidden="true" />
                    <span>
                      {currentOutage.category === 'Water' ? t.callVodovod : t.callEvn}
                    </span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => onOpenReportOnMap(currentOutage)}
                  className="inline-flex min-h-[44px] items-center gap-1 px-1 text-xs font-bold uppercase tracking-[0.08em] text-garnet-700 hover:text-garnet-800"
                >
                  <span className="border-b border-garnet-700 pb-0.5">{t.inspectPin}</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onShareReport(currentOutage)}
                  aria-label={t.shareLabel}
                  className="inline-flex h-11 w-11 items-center justify-center rounded text-garnet-800 hover:bg-garnet-200/40"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                </button>

                {visibleOutages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setOutageIndex((i) => i + 1)}
                    className="inline-flex min-h-[44px] items-center px-1 text-xs font-semibold text-garnet-800 underline"
                  >
                    {(outageIndex % visibleOutages.length) + 1}/{visibleOutages.length} ·{' '}
                    {t.nextOutage}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onDismissOutage(currentOutage.id)}
                aria-label={t.dismiss}
                className="absolute right-1.5 top-1.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-garnet-800 hover:bg-garnet-200/40 sm:static"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      ) : hiddenOutageCount > 0 ? (
        <div className="mt-4 flex items-center justify-between border-y border-pearl-300 py-1.5 text-xs text-ink-700">
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangle className="h-3.5 w-3.5 text-garnet-700" aria-hidden="true" />
            {t.outagesHidden(hiddenOutageCount)}
          </span>
          <button
            type="button"
            onClick={onRestoreOutages}
            className="min-h-[44px] px-2 font-semibold uppercase tracking-[0.06em] text-brass-700 hover:text-velvet-900"
          >
            {t.showAlerts}
          </button>
        </div>
      ) : null}

      {/* Unboxed 2-Column Editorial Composition */}
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.22fr_1fr] lg:gap-12">
        {/* Left Column: Next Bus Departures */}
        <section aria-labelledby="next-departures-heading">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2
              id="next-departures-heading"
              className="text-[11px] font-bold uppercase tracking-[0.14em] text-brass-700"
            >
              {t.nextDeparturesHeading}
            </h2>
            <button
              type="button"
              onClick={onGoToTransit}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-velvet-900 hover:text-brass-700"
            >
              {t.fullSchedule}
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {routesLoading ? (
            <div className="divide-y divide-pearl-300 border-t border-pearl-300">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="h-24 animate-pulse py-5">
                  <div className="h-7 w-24 rounded bg-pearl-200" />
                  <div className="mt-2 h-4 w-44 rounded bg-pearl-200/70" />
                </div>
              ))}
            </div>
          ) : nextDepartures.length === 0 ? (
            <div className="border-t border-pearl-300 py-8 text-sm text-ink-600">
              {t.noUpcomingBuses}
            </div>
          ) : (
            <div className="divide-y divide-pearl-300 border-y border-pearl-300">
              {nextDepartures.map((route) => {
                const isSoon =
                  !route.isTomorrow &&
                  route.minutesUntilNext !== null &&
                  route.minutesUntilNext <= 20;
                const activeDelays = findActiveDelaysForRoute(route, localizedReports);
                const leadDelay = activeDelays[0] ?? null;
                const isCancelled = leadDelay?.category.toLowerCase() === 'cancelledbus';

                return (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => onSelectRoute(route.id)}
                    className="group flex w-full flex-col gap-1.5 py-3.5 text-left transition-colors hover:bg-pearl-200/45 sm:grid sm:grid-cols-[106px_minmax(0,1fr)_auto] sm:items-baseline sm:gap-4 sm:px-2"
                  >
                    <div className="flex items-baseline justify-between gap-2 sm:contents">
                      <span className="font-serif text-[32px] font-normal leading-none text-velvet-900 tabular-nums sm:text-[36px]">
                        {route.nextDeparture}
                      </span>

                      <span
                        className={`shrink-0 rounded px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums sm:order-3 sm:px-2.5 sm:py-1 ${
                          isSoon
                            ? 'bg-pine-50 text-pine-700'
                            : 'bg-pearl-200 text-velvet-900'
                        }`}
                      >
                        {formatCountdown(route.minutesUntilNext, route.isTomorrow, lang)}
                      </span>
                    </div>

                    <div className="min-w-0 max-w-full sm:order-2">
                      <span className="flex flex-wrap items-center gap-1.5 text-[15px] font-semibold text-velvet-900 group-hover:text-brass-800 sm:text-[16px]">
                        <span>{localizePlaceName(route.origin, lang)}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-brass-600" aria-hidden="true" />
                        <span>{localizePlaceName(route.destination, lang)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-ink-600">
                        {localizeOperatorName(route.operator, lang)}
                      </span>

                      {/* Unified Cobalt Square signal for delays (Garnet strictly for Cancelled) */}
                      {leadDelay && (
                        <span
                          className={`mt-1.5 flex min-w-0 max-w-full items-center gap-1.5 text-xs font-semibold ${
                            isCancelled ? 'text-garnet-700' : 'text-cobalt-700'
                          }`}
                        >
                          <span
                            className={`h-2 w-2 shrink-0 rounded-[2px] ${
                              isCancelled ? 'bg-garnet-700' : 'bg-cobalt-700'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {formatConciseDelay(leadDelay, lang)}
                            {activeDelays.length > 1 ? ` (+${activeDelays.length - 1})` : ''}
                          </span>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Neighborhood Register */}
        <section aria-labelledby="recent-reports-heading">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2
              id="recent-reports-heading"
              className="text-[11px] font-bold uppercase tracking-[0.14em] text-brass-700"
            >
              {t.neighborhoodRegister}
            </h2>
            <button
              type="button"
              onClick={onGoToMap}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-velvet-900 hover:text-brass-700"
            >
              {t.openMapOverview} ({reports.length})
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {reportsLoading ? (
            <div className="divide-y divide-pearl-300 border-t border-pearl-300">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="h-24 animate-pulse py-4">
                  <div className="h-3 w-28 rounded bg-pearl-200" />
                  <div className="mt-2 h-5 w-3/4 rounded bg-pearl-200/80" />
                </div>
              ))}
            </div>
          ) : recentReports.length === 0 ? (
            <div className="border-t border-pearl-300 py-8 text-sm text-ink-600">
              {t.noReportsYet}
            </div>
          ) : (
            <div className="divide-y divide-pearl-300 border-y border-pearl-300">
              {recentReports.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => onOpenReportOnMap(report)}
                  className="group block w-full py-4 text-left transition-colors hover:bg-pearl-200/45 sm:px-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <CategoryBadge
                        reportType={report.reportType}
                        category={report.category}
                        lang={lang}
                      />
                      <StatusBadge status={report.status} lang={lang} />
                    </div>
                    <span className="font-mono text-xs text-ink-500">
                      {formatRelativeTime(report.createdAt, lang)}
                    </span>
                  </div>

                  <h3 className="mt-1.5 font-serif text-[19px] font-medium leading-snug text-velvet-900 group-hover:text-brass-800">
                    {report.title}
                  </h3>

                  {report.description && (
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-ink-600">
                      {report.description}
                    </p>
                  )}

                  {((report.confirmations ?? 1) > 1 || (report.commentCount ?? 0) > 0) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-[11px] font-semibold text-brass-700 tabular-nums">
                      {(report.confirmations ?? 1) > 1 && (
                        <span>{t.confirmationsCount(report.confirmations)}</span>
                      )}
                      {(report.commentCount ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" aria-hidden="true" />
                          {t.commentsLabel} ({report.commentCount})
                        </span>
                      )}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
