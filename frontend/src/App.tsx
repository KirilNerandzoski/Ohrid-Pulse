import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CloudUpload,
  RefreshCw,
  RotateCcw,
  WifiOff,
  X,
} from 'lucide-react';
import { ApiError } from './api/client';
import { AuthModal } from './components/AuthModal';
import { BottomNav } from './components/BottomNav';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { CivicInfoModal } from './components/CivicInfoModal';
import { DelayReportModal } from './components/DelayReportModal';
import { EditReportModal } from './components/EditReportModal';
import { HomeView } from './components/HomeView';
import { MapReportsView } from './components/MapReportsView';
import { MobileHeader } from './components/MobileHeader';
import { ReportModal } from './components/ReportModal';
import { SidebarRail } from './components/SidebarRail';
import { TransitView } from './components/TransitView';
import { useAuth } from './hooks/useAuth';
import { useReports } from './hooks/useReports';
import { useRoutes } from './hooks/useRoutes';
import { useSkopjeClock } from './hooks/useSkopjeClock';
import { localizePlaceName } from './i18n/ohridData';
import { type Language, TRANSLATIONS } from './i18n/translations';
import type {
  ActiveSeason,
  AuthMode,
  BusRoute,
  ChangePasswordPayload,
  CreateReportPayload,
  LoginPayload,
  RegisterPayload,
  Report,
  ReportStatus,
  TabId,
  UpdateReportPayload,
} from './types';
import { getStatusLabel } from './utils/categories';
import { localizeError } from './utils/errors';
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
  season: ActiveSeason | null;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const reportParam = params.get('report');
    const routeParam = params.get('route');
    const seasonParam = params.get('season');
    const parsedSeason: ActiveSeason | null =
      seasonParam === 'Winter' || seasonParam === 'Summer' ? seasonParam : null;

    if (reportParam && /^\d+$/.test(reportParam)) {
      return { tab: 'map', reportId: Number(reportParam), routeId: null, season: parsedSeason };
    }
    if (routeParam && /^\d+$/.test(routeParam)) {
      return { tab: 'transit', reportId: null, routeId: Number(routeParam), season: parsedSeason };
    }
  } catch {
    // Ignore URL parse errors
  }
  return { tab: 'home', reportId: null, routeId: null, season: null };
}

function clearDeepLinkParams(): void {
  try {
    if (window.location.search) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  } catch {
    // Ignore history API restrictions
  }
}

interface ToastState {
  message: string;
  variant?: 'default' | 'error';
  durationMs: number;
  undo?: { reportId: number; previousStatus: ReportStatus };
}

export default function App() {
  const initialLink = useMemo(() => readInitialDeepLink(), []);
  const [lang, setLang] = useState<Language>(() => readInitialLanguage());
  const [activeTab, setActiveTab] = useState<TabId>(initialLink.tab);
  const [selectedSeason, setSelectedSeason] = useState<ActiveSeason>(
    () => initialLink.season ?? getCurrentSkopjeSeason(),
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
  const [editingReport, setEditingReport] = useState<Report | null>(null);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string | null>(null);

  // Auth modal + pending gated action queue
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('login');
  const [authReason, setAuthReason] = useState<string | null>(null);
  const pendingActionRef = useRef<(() => void) | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const { time: clockTime, tzLabel: clockTz } = useSkopjeClock();
  const t = TRANSLATIONS[lang];

  const { user, isAuthenticated, isSuperAdmin, login, register, changePassword, logout } = useAuth();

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
    queuedCount,
    refresh: refreshReports,
    flushOutbox,
    addReport,
    editReport,
    removeReport,
    changeStatus,
    confirmReport,
    adjustCommentCount,
  } = useReports(undefined, user?.id ?? null);

  const clearToastTimer = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);

  const scheduleToastDismiss = useCallback(
    (durationMs: number) => {
      clearToastTimer();
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, durationMs);
    },
    [clearToastTimer],
  );

  const showToast = useCallback(
    (next: Omit<ToastState, 'durationMs'>, durationMs = 4500) => {
      setToast({ ...next, durationMs });
      scheduleToastDismiss(durationMs);
    },
    [scheduleToastDismiss],
  );

  const dismissToast = useCallback(() => {
    clearToastTimer();
    setToast(null);
  }, [clearToastTimer]);

  // Automatically sync queued offline reports when lakeside connectivity returns
  useEffect(() => {
    const syncWhenOnline = () => {
      if (!isAuthenticated) return;
      void flushOutbox().then((synced) => {
        if (synced > 0) {
          showToast({ message: t.toastOutboxSynced(synced) }, 4500);
        }
      });
    };

    window.addEventListener('online', syncWhenOnline);
    if (navigator.onLine && queuedCount > 0 && isAuthenticated) {
      syncWhenOnline();
    }
    return () => window.removeEventListener('online', syncWhenOnline);
  }, [flushOutbox, queuedCount, isAuthenticated, showToast, t]);

  // Notify if an initial deep-link ID does not exist after data finishes loading
  useEffect(() => {
    if (initialLink.reportId && !reportsLoading && reports.length > 0) {
      if (!reports.some((r) => r.id === initialLink.reportId)) {
        setFocusedReportId(null);
        clearDeepLinkParams();
        showToast({ message: t.deepLinkNotFound }, 4000);
      }
    }
  }, [initialLink.reportId, reportsLoading, reports, showToast, t.deepLinkNotFound]);

  useEffect(() => {
    if (initialLink.routeId && !routesLoading && routes.length > 0) {
      if (!routes.some((r) => r.id === initialLink.routeId)) {
        setFocusedRouteId(null);
        clearDeepLinkParams();
        showToast({ message: t.deepLinkNotFound }, 4000);
      }
    }
  }, [initialLink.routeId, routesLoading, routes, showToast, t.deepLinkNotFound]);

  const openAuthModal = useCallback(
    (mode: AuthMode = 'login', reason: string | null = null, onAfterAuth?: () => void) => {
      setAuthModalMode(mode);
      setAuthReason(reason);
      pendingActionRef.current = onAfterAuth ?? null;
      setAuthModalOpen(true);
    },
    [],
  );

  const requireAuth = useCallback(
    (reason: string, action: () => void) => {
      if (isAuthenticated) {
        action();
        return;
      }
      openAuthModal('login', reason, action);
    },
    [isAuthenticated, openAuthModal],
  );

  const handleOpenReportModal = useCallback(
    (coords?: { lat: number; lng: number }) => {
      requireAuth(t.authReasonReport, () => {
        setReportModalCoords(coords ?? null);
        setReportModalOpen(true);
      });
    },
    [requireAuth, t.authReasonReport],
  );

  // Subtle non-intrusive desktop keyboard shortcuts (1/2/3 tabs, n new report)
  useEffect(() => {
    const anyModalOpen =
      reportModalOpen ||
      Boolean(delayRoute) ||
      Boolean(editingReport) ||
      changePasswordOpen ||
      authModalOpen ||
      aboutOpen;
    if (anyModalOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (document.activeElement?.tagName ?? '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === '1') setActiveTab('home');
      else if (e.key === '2') setActiveTab('transit');
      else if (e.key === '3') setActiveTab('map');
      else if (e.key === 'n') {
        e.preventDefault();
        handleOpenReportModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    reportModalOpen,
    delayRoute,
    editingReport,
    changePasswordOpen,
    authModalOpen,
    aboutOpen,
    handleOpenReportModal,
  ]);

  const handleLogin = useCallback(
    async (payload: LoginPayload) => {
      const signedInUser = await login(payload);
      setAuthModalOpen(false);
      setAuthReason(null);
      showToast({ message: t.toastSignedIn(signedInUser.displayName) }, 3500);
      const nextAction = pendingActionRef.current;
      pendingActionRef.current = null;
      nextAction?.();
    },
    [login, showToast, t],
  );

  const handleRegister = useCallback(
    async (payload: RegisterPayload) => {
      const createdUser = await register(payload);
      setAuthModalOpen(false);
      setAuthReason(null);
      showToast({ message: t.toastAccountCreated(createdUser.displayName) }, 4000);
      const nextAction = pendingActionRef.current;
      pendingActionRef.current = null;
      nextAction?.();
    },
    [register, showToast, t],
  );

  const handleLogout = useCallback(() => {
    logout();
    setReportModalOpen(false);
    setDelayRoute(null);
    setEditingReport(null);
    setChangePasswordOpen(false);
    showToast({ message: t.toastSignedOut }, 3500);
  }, [logout, showToast, t.toastSignedOut]);

  const handleUnauthorizedError = useCallback(
    (err: unknown, reason: string) => {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        openAuthModal('login', reason);
        return true;
      }
      return false;
    },
    [logout, openAuthModal],
  );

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
      const seasonQuery =
        route.season === 'Winter' || route.season === 'Summer'
          ? `&season=${route.season}`
          : '';
      const url = `${window.location.origin}${window.location.pathname}?route=${route.id}${seasonQuery}`;
      void shareUrl(t.appName, `${origin} → ${dest} (${t.navTransit})`, url);
    },
    [shareUrl, t.appName, t.navTransit, lang],
  );

  const handleConfirmReport = useCallback(
    async (id: number) => {
      requireAuth(t.authReasonConfirm, () => {
        void (async () => {
          try {
            const updated = await confirmReport(id);
            if (updated) {
              showToast({ message: t.toastConfirmed }, 3200);
            }
          } catch (err) {
            if (!handleUnauthorizedError(err, t.authReasonConfirm)) {
              showToast({ message: localizeError(err, lang), variant: 'error' }, 4500);
            }
          }
        })();
      });
    },
    [
      requireAuth,
      confirmReport,
      showToast,
      t.authReasonConfirm,
      t.toastConfirmed,
      handleUnauthorizedError,
      lang,
    ],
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

  const handleOpenDelayModal = useCallback(
    (route: BusRoute) => {
      requireAuth(t.authReasonDelay, () => {
        setDelayRoute(route);
      });
    },
    [requireAuth, t.authReasonDelay],
  );

  const handleCreateReport = useCallback(
    async (payload: CreateReportPayload) => {
      try {
        const result = await addReport(payload, user);
        if (result.queuedOffline) {
          showToast({ message: t.toastQueuedOffline }, 5000);
          return;
        }
        showToast({ message: t.toastReportCreated });
        if (result.report && result.report.lat !== null && result.report.lng !== null) {
          setFocusedReportId(result.report.id);
          setActiveTab('map');
        }
      } catch (err) {
        if (handleUnauthorizedError(err, t.authReasonReport)) {
          throw new Error(t.authReasonReport);
        }
        throw err;
      }
    },
    [
      addReport,
      user,
      showToast,
      t.toastQueuedOffline,
      t.toastReportCreated,
      t.authReasonReport,
      handleUnauthorizedError,
    ],
  );

  const handleCreateDelay = useCallback(
    async (payload: CreateReportPayload) => {
      try {
        const result = await addReport(payload, user);
        showToast({
          message: result.queuedOffline ? t.toastQueuedOffline : t.toastDelayCreated,
        });
      } catch (err) {
        if (handleUnauthorizedError(err, t.authReasonDelay)) {
          throw new Error(t.authReasonDelay);
        }
        throw err;
      }
    },
    [
      addReport,
      user,
      showToast,
      t.toastQueuedOffline,
      t.toastDelayCreated,
      t.authReasonDelay,
      handleUnauthorizedError,
    ],
  );

  const handleEditReportSubmit = useCallback(
    async (id: number, payload: UpdateReportPayload) => {
      await editReport(id, payload);
      showToast({ message: t.toastReportUpdated }, 3200);
    },
    [editReport, showToast, t.toastReportUpdated],
  );

  const handleDeleteReport = useCallback(
    async (id: number) => {
      try {
        await removeReport(id);
        if (editingReport?.id === id) setEditingReport(null);
        showToast({ message: t.toastReportDeleted }, 3200);
      } catch (err) {
        if (!handleUnauthorizedError(err, t.authReasonReport)) {
          showToast({ message: localizeError(err, lang), variant: 'error' }, 4500);
        }
        throw err;
      }
    },
    [
      removeReport,
      editingReport?.id,
      showToast,
      t.toastReportDeleted,
      t.authReasonReport,
      handleUnauthorizedError,
      lang,
    ],
  );

  const handleChangePassword = useCallback(
    async (payload: ChangePasswordPayload) => {
      await changePassword(payload);
      showToast({ message: t.toastPasswordUpdated }, 3500);
    },
    [changePassword, showToast, t.toastPasswordUpdated],
  );

  const handleUpdateStatus = useCallback(
    async (id: number, status: ReportStatus, previousStatus: ReportStatus) => {
      if (!isAuthenticated) {
        openAuthModal('login', t.authReasonStatus);
        return;
      }
      if (!isSuperAdmin) {
        showToast({ message: t.toastSuperAdminOnly, variant: 'error' }, 4000);
        return;
      }
      try {
        await changeStatus(id, status);
        showToast(
          {
            message: t.toastStatusUpdated(getStatusLabel(status, lang)),
            undo: { reportId: id, previousStatus },
          },
          6000,
        );
      } catch (err) {
        if (err instanceof ApiError && err.status === 403) {
          showToast({ message: t.toastSuperAdminOnly, variant: 'error' }, 4000);
          return;
        }
        if (!handleUnauthorizedError(err, t.authReasonStatus)) {
          showToast({ message: localizeError(err, lang), variant: 'error' }, 4500);
        }
      }
    },
    [
      isAuthenticated,
      isSuperAdmin,
      openAuthModal,
      changeStatus,
      showToast,
      t,
      lang,
      handleUnauthorizedError,
    ],
  );

  const handleUndoStatus = useCallback(async () => {
    if (!toast?.undo || !isSuperAdmin) return;
    const { reportId, previousStatus } = toast.undo;
    dismissToast();
    try {
      await changeStatus(reportId, previousStatus);
      showToast({ message: t.toastUndone }, 2800);
    } catch (err) {
      if (!handleUnauthorizedError(err, t.authReasonStatus)) {
        showToast({ message: localizeError(err, lang), variant: 'error' }, 4500);
      }
    }
  }, [
    toast,
    isSuperAdmin,
    dismissToast,
    changeStatus,
    showToast,
    t.toastUndone,
    t.authReasonStatus,
    handleUnauthorizedError,
    lang,
  ]);

  const activeReportCount = useMemo(
    () => reports.filter((r) => r.status !== 'Resolved').length,
    [reports],
  );

  const apiErrors = [routesError, reportsError].filter(
    (msg, idx, arr): msg is string => Boolean(msg) && arr.indexOf(msg) === idx,
  );
  const isPreviewMode = routesPreview || reportsPreview;
  const isRefreshing = routesRefreshing || reportsRefreshing;
  const hasSystemStrip = Boolean(offlineCacheTime || isPreviewMode || queuedCount > 0);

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
        user={user}
        onOpenAuth={(mode) => openAuthModal(mode ?? 'login')}
        onOpenChangePassword={() => setChangePasswordOpen(true)}
        onLogout={handleLogout}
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
        user={user}
        onOpenAuth={(mode) => openAuthModal(mode ?? 'login')}
        onOpenChangePassword={() => setChangePasswordOpen(true)}
        onLogout={handleLogout}
        onRefresh={handleRefreshAll}
        onOpenAbout={() => setAboutOpen(true)}
      />

      {/* Main Luminous Pearl-Ivory Column */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* System Strip: strictly reserved for Offline Outbox, Cached Schedules, or Sample Preview */}
        {apiErrors.length === 0 && hasSystemStrip && (
          <div className="shrink-0 border-b border-pearl-300 bg-pearl-100 px-4 py-1 text-xs text-ink-600 lg:px-12">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium">
                {queuedCount > 0 ? (
                  <>
                    <CloudUpload className="h-3.5 w-3.5 shrink-0 text-brass-700" aria-hidden="true" />
                    <span className="truncate">{t.queuedOfflineBanner(queuedCount)}</span>
                  </>
                ) : offlineCacheTime ? (
                  <>
                    <WifiOff className="h-3.5 w-3.5 shrink-0 text-brass-700" aria-hidden="true" />
                    <span className="truncate">{t.cachedOfflineNotice(offlineCacheTime)}</span>
                  </>
                ) : (
                  <span className="truncate">{t.previewNotice}</span>
                )}
              </span>

              <button
                type="button"
                onClick={handleRefreshAll}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1 font-semibold text-velvet-900 underline decoration-brass-500 hover:text-brass-800"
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
              isPreviewMode={isPreviewMode}
              clockTime={clockTime}
              lang={lang}
              focusedRouteId={focusedRouteId}
              onClearFocusedRoute={() => {
                setFocusedRouteId(null);
                clearDeepLinkParams();
              }}
              onReportDelay={handleOpenDelayModal}
              onShareRoute={handleShareRoute}
              onInspectDelayReport={handleOpenReportOnMap}
            />
          )}

          {activeTab === 'map' && (
            <MapReportsView
              reports={reports}
              loading={reportsLoading}
              isPreviewMode={isPreviewMode}
              lang={lang}
              clockTime={clockTime}
              user={user}
              isSuperAdmin={isSuperAdmin}
              confirmedIds={confirmedIds}
              focusedReportId={focusedReportId}
              onClearFocus={() => {
                setFocusedReportId(null);
                clearDeepLinkParams();
              }}
              onUpdateStatus={handleUpdateStatus}
              onConfirmReport={handleConfirmReport}
              onShareReport={handleShareReport}
              onEditReport={(report) => setEditingReport(report)}
              onDeleteReport={handleDeleteReport}
              onRequireAuthForComment={() => openAuthModal('login', t.authReasonComment)}
              onCommentCountDelta={adjustCommentCount}
              onNotify={(message) => showToast({ message }, 4000)}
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

      <EditReportModal
        report={editingReport}
        lang={lang}
        onClose={() => setEditingReport(null)}
        onSubmit={handleEditReportSubmit}
      />

      <ChangePasswordModal
        isOpen={changePasswordOpen}
        lang={lang}
        onClose={() => setChangePasswordOpen(false)}
        onSubmit={handleChangePassword}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        reasonMessage={authReason}
        lang={lang}
        onClose={() => {
          setAuthModalOpen(false);
          setAuthReason(null);
          pendingActionRef.current = null;
        }}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />

      <CivicInfoModal
        isOpen={aboutOpen}
        lang={lang}
        onClose={() => setAboutOpen(false)}
      />

      {toast && (
        <div
          role={toast.variant === 'error' ? 'alert' : 'status'}
          aria-live={toast.variant === 'error' ? 'assertive' : 'polite'}
          onMouseEnter={clearToastTimer}
          onMouseLeave={() => scheduleToastDismiss(toast.durationMs)}
          onFocus={clearToastTimer}
          onBlur={() => scheduleToastDismiss(toast.durationMs)}
          className={`fixed left-1/2 top-16 z-[1100] flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-2.5 rounded border py-1.5 pl-3.5 pr-1.5 text-xs font-semibold shadow-xl lg:bottom-6 lg:top-auto ${
            toast.variant === 'error'
              ? 'border-garnet-200 bg-garnet-800 text-white'
              : 'border-brass-500/70 bg-velvet-900 text-pearl-100'
          }`}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-brass-400" aria-hidden="true" />
          )}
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
          <button
            type="button"
            onClick={dismissToast}
            aria-label={t.dismissNotification}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded text-velvet-mist hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
