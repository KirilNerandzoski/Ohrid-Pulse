import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, RotateCcw, WifiOff } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { CivicInfoModal } from './components/CivicInfoModal';
import { DelayReportModal } from './components/DelayReportModal';
import { HomeView } from './components/HomeView';
import { MapReportsView } from './components/MapReportsView';
import { MobileHeader } from './components/MobileHeader';
import { ReportModal } from './components/ReportModal';
import { SidebarRail } from './components/SidebarRail';
import { TransitView } from './components/TransitView';
import { useReports } from './hooks/useReports';
import { useRoutes } from './hooks/useRoutes';
import { useSkopjeClock } from './hooks/useSkopjeClock';
import { localizePlaceName } from './i18n/ohridData';
import { type Language, TRANSLATIONS } from './i18n/translations';
import type {
  ActiveSeason,
  BusRoute,
  CreateReportPayload,
  Report,
  ReportStatus,
  TabId,
} from './types';
import { getStatusLabel } from './utils/categories';
import { getCurrentSkopjeSeason } from './utils/time';

const LANG_STORAGE_KEY = 'ohrid-pulse:lang';

function readInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'mk' || saved === 'en') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'en';
}

function readInitialDeepLink(): {
  tab: TabId;
  reportId: number | null;
  routeId: number | null;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const reportParam = params.get('report');
    const routeParam = params.get('route');
    if (reportParam && /^\d+$/.test(reportParam)) {
      return { tab: 'map', reportId: Number(reportParam), routeId: null };
    }
    if (routeParam && /^\d+$/.test(routeParam)) {
      return { tab: 'transit', reportId: null, routeId: Number(routeParam) };
    }
  } catch {
    // Ignore URL parse errors
  }
  return { tab: 'home', reportId: null, routeId: null };
}

interface ToastState {
  message: string;
  undo?: { reportId: number; previousStatus: ReportStatus };
}

export default function App() {
  const initialLink = useMemo(() => readInitialDeepLink(), []);
  const [lang, setLang] = useState<Language>(() => readInitialLanguage());
  const [activeTab, setActiveTab] = useState<TabId>(initialLink.tab);
  const [selectedSeason, setSelectedSeason] = useState<ActiveSeason>(() =>
    getCurrentSkopjeSeason(),
  );
  const [dismissedOutageIds, setDismissedOutageIds] = useState<number[]>([]);
  const [focusedReportId, setFocusedReportId] = useState<number | null>(
    initialLink.reportId,
  );
  const [focusedRouteId, setFocusedRouteId] = useState<number | null>(
    initialLink.routeId,
  );

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportModalCoords, setReportModalCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [delayRoute, setDelayRoute] = useState<BusRoute | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const { time: clockTime, tzLabel: clockTz } = useSkopjeClock();
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.pageTitle;
    const skipLink = document.getElementById('skip-to-content');
    if (skipLink) {
      skipLink.textContent = t.skipToContent;
    }
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, [lang, t.pageTitle, t.skipToContent]);

  const {
    routes,
    loading: routesLoading,
    refreshing: routesRefreshing,
    error: routesError,
    isPreviewMode: routesPreview,
    offlineCacheTime,
    refresh: refreshRoutes,
  } = useRoutes(selectedSeason);

  const {
    reports,
    loading: reportsLoading,
    refreshing: reportsRefreshing,
    error: reportsError,
    isPreviewMode: reportsPreview,
    confirmedIds,
    refresh: refreshReports,
    addReport,
    changeStatus,
    confirmReport,
  } = useReports();

  const showToast = useCallback((next: ToastState, durationMs = 4500) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(next);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  const shareUrl = useCallback(
    async (title: string, text: string, url: string) => {
      try {
        if (typeof navigator.share === 'function') {
          await navigator.share({ title, text, url });
          return;
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }

      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
          showToast({ message: t.toastLinkCopied });
          return;
        }
      } catch {
        // Fallback below
      }

      // Final fallback for restricted contexts
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand('copy');
        showToast({ message: t.toastLinkCopied });
      } finally {
        document.body.removeChild(input);
      }
    },
    [showToast, t.toastLinkCopied],
  );

  const handleShareReport = useCallback(
    (report: Report) => {
      const url = `${window.location.origin}${window.location.pathname}?report=${report.id}`;
      void shareUrl(t.appName, report.title, url);
    },
    [shareUrl, t.appName],
  );

  const handleShareRoute = useCallback(
    (route: BusRoute) => {
      const origin = localizePlaceName(route.origin, lang);
      const dest = localizePlaceName(route.destination, lang);
      const url = `${window.location.origin}${window.location.pathname}?route=${route.id}`;
      void shareUrl(t.appName, `${origin} → ${dest} (${t.navTransit})`, url);
    },
    [shareUrl, t.appName, t.navTransit, lang],
  );

  const handleConfirmReport = useCallback(
    async (id: number) => {
      const updated = await confirmReport(id);
      if (updated) {
        showToast({ message: t.toastConfirmed }, 3200);
      }
    },
    [confirmReport, showToast, t.toastConfirmed],
  );

  const handleRefreshAll = useCallback(() => {
    void refreshRoutes();
    void refreshReports();
    setLastUpdatedTime(clockTime);
  }, [refreshRoutes, refreshReports, clockTime]);

  const handleOpenReportOnMap = useCallback((report: Report) => {
    setFocusedReportId(report.id);
    setActiveTab('map');
  }, []);

  const handleGoToMapOverview = useCallback(() => {
    setFocusedReportId(null);
    setActiveTab('map');
  }, []);

  const handleSelectRouteFromHome = useCallback((routeId: number) => {
    setFocusedRouteId(routeId);
    setActiveTab('transit');
  }, []);

  const handleOpenReportModal = useCallback(
    (coords?: { lat: number; lng: number }) => {
      setReportModalCoords(coords ?? null);
      setReportModalOpen(true);
    },
    [],
  );

  const handleCreateReport = useCallback(
    async (payload: CreateReportPayload) => {
      const created = await addReport(payload);
      showToast({ message: t.toastReportCreated });
      if (created.lat !== null && created.lng !== null) {
        setFocusedReportId(created.id);
        setActiveTab('map');
      }
    },
    [addReport, showToast, t.toastReportCreated],
  );

  const handleCreateDelay = useCallback(
    async (payload: CreateReportPayload) => {
      await addReport(payload);
      showToast({ message: t.toastDelayCreated });
    },
    [addReport, showToast, t.toastDelayCreated],
  );

  const handleUpdateStatus = useCallback(
    async (id: number, status: ReportStatus, previousStatus: ReportStatus) => {
      await changeStatus(id, status);
      showToast(
        {
          message: t.toastStatusUpdated(getStatusLabel(status, lang)),
          undo: { reportId: id, previousStatus },
        },
        6000,
      );
    },
    [changeStatus, showToast, t, lang],
  );

  const handleUndoStatus = useCallback(async () => {
    if (!toast?.undo) return;
    const { reportId, previousStatus } = toast.undo;
    setToast(null);
    await changeStatus(reportId, previousStatus);
    showToast({ message: t.toastUndone }, 2800);
  }, [toast, changeStatus, showToast, t.toastUndone]);

  const activeReportCount = useMemo(
    () => reports.filter((r) => r.status !== 'Resolved').length,
    [reports],
  );

  const apiErrors = [routesError, reportsError].filter(
    (msg, idx, arr): msg is string => Boolean(msg) && arr.indexOf(msg) === idx,
  );
  const isPreviewMode = routesPreview || reportsPreview;
  const isRefreshing = routesRefreshing || reportsRefreshing;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-pearl-100 text-velvet-900 lg:flex-row">
      {/* Desktop Persistent Midnight-Velvet Navigation Rail */}
      <SidebarRail
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        routeCount={routes.length}
        activeReportCount={activeReportCount}
        clockTime={clockTime}
        clockTz={clockTz}
        lang={lang}
        onToggleLang={setLang}
        isRefreshing={isRefreshing}
        lastUpdatedTime={lastUpdatedTime}
        onRefresh={handleRefreshAll}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenNewReport={() => handleOpenReportModal()}
      />

      {/* Mobile Midnight-Velvet Header */}
      <MobileHeader
        onChangeTab={setActiveTab}
        clockTime={clockTime}
        lang={lang}
        onToggleLang={setLang}
        isRefreshing={isRefreshing}
        onRefresh={handleRefreshAll}
        onOpenAbout={() => setAboutOpen(true)}
      />

      {/* Main Luminous Pearl-Ivory Column */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {apiErrors.length === 0 && (offlineCacheTime || isPreviewMode) && (
          <div className="shrink-0 border-b border-pearl-300 bg-pearl-100 px-4 py-1 text-xs text-ink-600 lg:px-12">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium">
                {offlineCacheTime && (
                  <WifiOff className="h-3.5 w-3.5 shrink-0 text-brass-700" aria-hidden="true" />
                )}
                <span className="truncate">
                  {offlineCacheTime
                    ? t.cachedOfflineNotice(offlineCacheTime)
                    : t.previewNotice}
                </span>
              </span>
              <button
                type="button"
                onClick={handleRefreshAll}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 font-semibold text-velvet-900 underline decoration-brass-500 hover:text-brass-800"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                {t.reconnect}
              </button>
            </div>
          </div>
        )}

        {apiErrors.length > 0 && (
          <div
            role="alert"
            className="shrink-0 border-b border-garnet-200 bg-garnet-50 px-4 py-2 text-xs text-garnet-800 lg:px-14"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                {apiErrors.map((err) => (
                  <p key={err} className="inline-flex items-center gap-2 font-semibold">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{err}</span>
                  </p>
                ))}
              </div>
              <button
                type="button"
                onClick={handleRefreshAll}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded border border-garnet-200 bg-white px-3 font-semibold text-garnet-800 hover:bg-garnet-50"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                {t.retry}
              </button>
            </div>
          </div>
        )}

        <main
          id="main-content"
          key={activeTab}
          className={`sheet-enter flex-1 min-h-0 ${
            activeTab === 'map' ? 'overflow-hidden' : 'overflow-x-hidden overflow-y-auto'
          }`}
        >
          {activeTab === 'home' && (
            <HomeView
              routes={routes}
              routesLoading={routesLoading}
              reports={reports}
              reportsLoading={reportsLoading}
              confirmedIds={confirmedIds}
              activeSeason={selectedSeason}
              isPreviewMode={isPreviewMode}
              clockTime={clockTime}
              lang={lang}
              dismissedOutageIds={dismissedOutageIds}
              onDismissOutage={(id) =>
                setDismissedOutageIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
              }
              onRestoreOutages={() => setDismissedOutageIds([])}
              onConfirmReport={handleConfirmReport}
              onShareReport={handleShareReport}
              onGoToTransit={() => setActiveTab('transit')}
              onSelectRoute={handleSelectRouteFromHome}
              onGoToMap={handleGoToMapOverview}
              onOpenReportOnMap={handleOpenReportOnMap}
              onOpenNewReport={() => handleOpenReportModal()}
            />
          )}

          {activeTab === 'transit' && (
            <TransitView
              season={selectedSeason}
              onSeasonChange={setSelectedSeason}
              routes={routes}
              reports={reports}
              loading={routesLoading}
              clockTime={clockTime}
              lang={lang}
              focusedRouteId={focusedRouteId}
              onClearFocusedRoute={() => setFocusedRouteId(null)}
              onReportDelay={(route) => setDelayRoute(route)}
              onShareRoute={handleShareRoute}
              onInspectDelayReport={handleOpenReportOnMap}
            />
          )}

          {activeTab === 'map' && (
            <MapReportsView
              reports={reports}
              loading={reportsLoading}
              lang={lang}
              clockTime={clockTime}
              confirmedIds={confirmedIds}
              focusedReportId={focusedReportId}
              onClearFocus={() => setFocusedReportId(null)}
              onUpdateStatus={handleUpdateStatus}
              onConfirmReport={handleConfirmReport}
              onShareReport={handleShareReport}
              onOpenReportModal={handleOpenReportModal}
            />
          )}
        </main>
      </div>

      {/* Mobile Midnight-Velvet Bottom Dock */}
      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        activeReportCount={activeReportCount}
        lang={lang}
      />

      <ReportModal
        isOpen={reportModalOpen}
        lang={lang}
        initialCoords={reportModalCoords}
        routes={routes}
        onClose={() => setReportModalOpen(false)}
        onSubmit={handleCreateReport}
      />

      <DelayReportModal
        route={delayRoute}
        lang={lang}
        onClose={() => setDelayRoute(null)}
        onSubmit={handleCreateDelay}
      />

      <CivicInfoModal
        isOpen={aboutOpen}
        lang={lang}
        onClose={() => setAboutOpen(false)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-[1100] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded border border-brass-500/70 bg-velvet-900 px-4 py-2 text-xs font-semibold text-pearl-100 shadow-xl lg:bottom-6"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-brass-400" aria-hidden="true" />
          <span className="truncate">{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={handleUndoStatus}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t.undo}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
