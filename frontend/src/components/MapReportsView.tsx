import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  List,
  Loader2,
  LocateFixed,
  MapPin,
  MessageSquare,
  Plus,
  UserCheck,
  X,
} from 'lucide-react';
import { localizeSeedReport } from '../data/previewSeed';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { Report, ReportStatus, ReportType, User } from '../types';
import {
  getFilterLabel,
  OHRID_CENTER,
  REPORT_TYPE_META,
} from '../utils/categories';
import { formatRelativeTime } from '../utils/time';
import { CategoryBadge } from './CategoryBadge';
import { ReportDetailSheet } from './ReportDetailSheet';
import { StatusBadge } from './StatusBadge';

interface MapReportsViewProps {
  reports: Report[];
  loading: boolean;
  isPreviewMode: boolean;
  lang: Language;
  clockTime: string;
  user: User | null;
  isSuperAdmin: boolean;
  confirmedIds: number[];
  focusedReportId: number | null;
  onClearFocus: () => void;
  onUpdateStatus: (
    id: number,
    status: ReportStatus,
    previousStatus: ReportStatus,
  ) => Promise<void>;
  onConfirmReport: (id: number) => Promise<void>;
  onShareReport: (report: Report) => void;
  onEditReport: (report: Report) => void;
  onDeleteReport: (id: number) => Promise<void>;
  onRequireAuthForComment: () => void;
  onCommentCountDelta: (reportId: number, delta: number) => void;
  onNotify: (message: string) => void;
  onOpenReportModal: (coords?: { lat: number; lng: number }) => void;
}

type FilterOption = 'All' | ReportType;

const FILTER_OPTIONS: FilterOption[] = ['All', 'Outage', 'Issue', 'BusDelay'];
const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

interface PositionedReport {
  report: Report;
  displayLat: number;
  displayLng: number;
}

function spreadOverlappingPins(items: Report[]): PositionedReport[] {
  const groups = new Map<string, Report[]>();
  for (const r of items) {
    if (r.lat === null || r.lng === null) continue;
    const key = `${r.lat.toFixed(5)},${r.lng.toFixed(5)}`;
    const bucket = groups.get(key);
    if (bucket) {
      bucket.push(r);
    } else {
      groups.set(key, [r]);
    }
  }

  const result: PositionedReport[] = [];
  for (const bucket of groups.values()) {
    if (bucket.length === 1) {
      const r = bucket[0];
      result.push({ report: r, displayLat: r.lat!, displayLng: r.lng! });
      continue;
    }

    const radiusLat = 0.0002;
    const radiusLng = 0.00026;
    bucket.forEach((r, idx) => {
      const angle = (2 * Math.PI * idx) / bucket.length - Math.PI / 2;
      result.push({
        report: r,
        displayLat: r.lat! + Math.sin(angle) * radiusLat,
        displayLng: r.lng! + Math.cos(angle) * radiusLng,
      });
    });
  }
  return result;
}

function createMarkerIcon(
  reportType: ReportType,
  status: ReportStatus,
  isSelected: boolean,
): L.DivIcon {
  const meta = REPORT_TYPE_META[reportType];
  const size = isSelected ? meta.pinSize + 6 : meta.pinSize;
  const half = size / 2;
  const isResolved = status === 'Resolved';
  const opacity = isResolved ? '0.62' : '1';
  const stroke = isSelected ? '#D4B26A' : '#F8F6F1';
  const strokeW = isSelected ? '3' : '2.2';
  const shadow = isSelected
    ? 'filter:drop-shadow(0 4px 8px rgba(18,35,52,0.5));'
    : 'filter:drop-shadow(0 3px 5px rgba(18,35,52,0.34));';

  const checkGlyph = `<path d="M11 16.2L14.2 19.4L20.5 12.8" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;

  let shapeSvg = '';
  if (meta.pinShape === 'diamond') {
    shapeSvg = `
      <rect x="6" y="6" width="20" height="20" rx="3" transform="rotate(45 16 16)" fill="${meta.pinColor}" stroke="${stroke}" stroke-width="${strokeW}"/>
      ${isResolved ? checkGlyph : '<path d="M16 10.5v6.5M16 20.2h.01" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>'}
    `;
  } else if (meta.pinShape === 'square') {
    shapeSvg = `
      <rect x="4" y="4" width="24" height="24" rx="5" fill="${meta.pinColor}" stroke="${stroke}" stroke-width="${strokeW}"/>
      ${isResolved ? checkGlyph : '<rect x="10.5" y="10.5" width="11" height="11" rx="2" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>'}
    `;
  } else {
    shapeSvg = `
      <circle cx="16" cy="16" r="12" fill="${meta.pinColor}" stroke="${stroke}" stroke-width="${strokeW}"/>
      ${isResolved ? checkGlyph : '<circle cx="16" cy="16" r="4" fill="#FFFFFF"/>'}
    `;
  }

  return L.divIcon({
    className: 'ohrid-marker-pin',
    iconSize: [size, size],
    iconAnchor: [half, half],
    popupAnchor: [0, -half],
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32" style="opacity:${opacity};${shadow}">${shapeSvg}</svg>`,
  });
}

function createQuickPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'ohrid-marker-pin',
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -13],
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 26 26" style="filter:drop-shadow(0 2px 4px rgba(18,35,52,0.38));"><circle cx="13" cy="13" r="10" fill="#122334" stroke="#D4B26A" stroke-width="2.4"/><path d="M13 8.5v9M8.5 13h9" stroke="#F8F6F1" stroke-width="2" stroke-linecap="round"/></svg>`,
  });
}

function MapFlyController({
  targetCoords,
  onHandled,
}: {
  targetCoords: { lat: number; lng: number } | null;
  onHandled: () => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!targetCoords) return;
    let cancelled = false;

    map.whenReady(() => {
      if (cancelled) return;
      try {
        map.stop();
        map.setView([targetCoords.lat, targetCoords.lng], 16, { animate: true });
      } catch {
        // Ignore transient Leaflet pane race on rapid tab mount
      }
      onHandled();
    });

    return () => {
      cancelled = true;
    };
  }, [map, targetCoords, onHandled]);

  return null;
}

function MapResizeSync({ trigger }: { trigger: string }) {
  const map = useMap();

  useEffect(() => {
    const id = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 60);
    return () => window.clearTimeout(id);
  }, [map, trigger]);

  return null;
}

/**
 * Tapping empty map space:
 * - If a Detail Sheet or Quick Pin is currently open, simply dismisses it (no surprise pin!).
 * - Otherwise drops a clean Quick Pin so residents can report at an exact spot.
 */
function MapTapHandler({
  hasOpenPanel,
  onDismissPanels,
  onDropQuickPin,
}: {
  hasOpenPanel: boolean;
  onDismissPanels: () => void;
  onDropQuickPin: (coords: { lat: number; lng: number }) => void;
}) {
  useMapEvents({
    click(event) {
      if (hasOpenPanel) {
        onDismissPanels();
        return;
      }
      onDropQuickPin({
        lat: Number(event.latlng.lat.toFixed(6)),
        lng: Number(event.latlng.lng.toFixed(6)),
      });
    },
  });
  return null;
}

export function MapReportsView({
  reports,
  loading,
  isPreviewMode,
  lang,
  clockTime,
  user,
  isSuperAdmin,
  confirmedIds,
  focusedReportId,
  onClearFocus,
  onUpdateStatus,
  onConfirmReport,
  onShareReport,
  onEditReport,
  onDeleteReport,
  onRequireAuthForComment,
  onCommentCountDelta,
  onNotify,
  onOpenReportModal,
}: MapReportsViewProps) {
  const t = TRANSLATIONS[lang];
  const [activeFilter, setActiveFilter] = useState<FilterOption>('All');
  const [hideResolved, setHideResolved] = useState(false);
  const [onlyMyReports, setOnlyMyReports] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [showListDrawer, setShowListDrawer] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const [flyTarget, setFlyTarget] = useState<{ lat: number; lng: number } | null>(null);
  const [quickPinCoords, setQuickPinCoords] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [locatingMe, setLocatingMe] = useState(false);
  const quickPinMarkerRef = useRef<L.Marker | null>(null);

  // Clear "My reports" filter if user signs out
  useEffect(() => {
    if (!user && onlyMyReports) {
      setOnlyMyReports(false);
    }
  }, [user, onlyMyReports]);

  // Auto-open quick-pin popup when user taps an empty spot on the map
  useEffect(() => {
    if (!quickPinCoords) return;
    const id = window.setTimeout(() => {
      quickPinMarkerRef.current?.openPopup();
    }, 60);
    return () => window.clearTimeout(id);
  }, [quickPinCoords]);

  const localizedReports = useMemo(() => {
    void clockTime;
    return reports.map((r) => localizeSeedReport(r, lang, isPreviewMode));
  }, [reports, lang, clockTime, isPreviewMode]);

  const baseFilteredReports = useMemo(() => {
    return localizedReports.filter((r) => {
      if (hideResolved && r.status === 'Resolved') return false;
      if (onlyMyReports && user) {
        return r.authorId === user.id;
      }
      return true;
    });
  }, [localizedReports, hideResolved, onlyMyReports, user]);

  const counts = useMemo(() => {
    const map: Record<FilterOption, number> = {
      All: baseFilteredReports.length,
      Outage: 0,
      Issue: 0,
      BusDelay: 0,
    };
    for (const r of baseFilteredReports) {
      map[r.reportType] += 1;
    }
    return map;
  }, [baseFilteredReports]);

  const filteredReports = useMemo(() => {
    if (activeFilter === 'All') return baseFilteredReports;
    return baseFilteredReports.filter((r) => r.reportType === activeFilter);
  }, [baseFilteredReports, activeFilter]);

  const positionedPins = useMemo(
    () => spreadOverlappingPins(filteredReports),
    [filteredReports],
  );

  // Live selected report derived from `localizedReports` so edits, status changes & language updates stay in sync without closing the sheet!
  const selectedReport = useMemo(
    () => localizedReports.find((r) => r.id === selectedReportId) ?? null,
    [localizedReports, selectedReportId],
  );

  // Escape closes detail sheet or list drawer
  useEffect(() => {
    if (!selectedReport && !showListDrawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedReport) {
          setSelectedReportId(null);
        } else if (showListDrawer) {
          setShowListDrawer(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedReport, showListDrawer]);

  // Handle external focus (from Home Inspect Pin, Transit Delay Inspect, or ?report=<id>)
  useEffect(() => {
    if (!focusedReportId) return;
    const match = localizedReports.find((r) => r.id === focusedReportId);
    if (!match) return;

    if (hideResolved && match.status === 'Resolved') setHideResolved(false);
    if (onlyMyReports && user && match.authorId !== user.id) setOnlyMyReports(false);
    if (activeFilter !== 'All' && activeFilter !== match.reportType) setActiveFilter('All');

    setQuickPinCoords(null);
    setShowListDrawer(false);
    setSelectedReportId(match.id);

    if (match.lat !== null && match.lng !== null) {
      const positioned = positionedPins.find((p) => p.report.id === match.id);
      setFlyTarget({
        lat: positioned ? positioned.displayLat : match.lat,
        lng: positioned ? positioned.displayLng : match.lng,
      });
    }
    onClearFocus();
  }, [
    focusedReportId,
    localizedReports,
    activeFilter,
    hideResolved,
    onlyMyReports,
    user,
    positionedPins,
    onClearFocus,
  ]);

  const handleStatusChange = async (
    id: number,
    status: ReportStatus,
    prevStatus: ReportStatus,
  ) => {
    setUpdatingId(id);
    try {
      await onUpdateStatus(id, status, prevStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteFromSheet = async (id: number) => {
    await onDeleteReport(id);
    if (selectedReportId === id) {
      setSelectedReportId(null);
    }
  };

  const handleLocateMe = () => {
    if (locatingMe) return;
    if (!navigator.geolocation) {
      onNotify(t.geoUnavailable);
      return;
    }
    setLocatingMe(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFlyTarget({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocatingMe(false);
      },
      () => {
        setLocatingMe(false);
        onNotify(t.geoDenied);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const handleSelectReport = (report: Report, coords?: { lat: number; lng: number }) => {
    setQuickPinCoords(null);
    setSelectedReportId(report.id);
    setShowListDrawer(false);
    if (coords) {
      setFlyTarget(coords);
    } else if (report.lat !== null && report.lng !== null) {
      const positioned = positionedPins.find((p) => p.report.id === report.id);
      setFlyTarget({
        lat: positioned ? positioned.displayLat : report.lat,
        lng: positioned ? positioned.displayLng : report.lng,
      });
    }
  };

  const resizeKey = `${showListDrawer}-${Boolean(selectedReport)}`;

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      {/* Top Filter Bar */}
      <div className="shrink-0 z-20 border-b border-pearl-300 bg-pearl-100 px-3 py-2 sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <div className="relative min-w-0 flex-1">
            <div
              role="group"
              aria-label={t.filterReportsAria}
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pr-8 sm:gap-2 sm:pr-0"
            >
              {FILTER_OPTIONS.map((option) => {
                const isSelected = activeFilter === option;
                const meta = option !== 'All' ? REPORT_TYPE_META[option] : null;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setActiveFilter(option)}
                    aria-pressed={isSelected}
                    className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors sm:px-3 ${
                      isSelected
                        ? 'border-velvet-900 bg-velvet-900 text-white'
                        : 'border-pearl-400 bg-white text-velvet-900 hover:bg-pearl-200/70'
                    }`}
                  >
                    {meta && meta.pinShape === 'diamond' && (
                      <span
                        className={`h-2 w-2 rotate-45 ${isSelected ? 'bg-brass-400' : meta.dotClass}`}
                        aria-hidden="true"
                      />
                    )}
                    {meta && meta.pinShape === 'circle' && (
                      <span
                        className={`h-2 w-2 rounded-full ${isSelected ? 'bg-brass-400' : meta.dotClass}`}
                        aria-hidden="true"
                      />
                    )}
                    {meta && meta.pinShape === 'square' && (
                      <span
                        className={`h-2 w-2 rounded-[2px] ${isSelected ? 'bg-brass-400' : meta.dotClass}`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{getFilterLabel(option, lang)}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[11px] leading-none tabular-nums ${
                        isSelected
                          ? 'bg-white/15 text-brass-300'
                          : 'bg-pearl-200 text-ink-700'
                      }`}
                    >
                      {counts[option]}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setHideResolved((prev) => !prev)}
                aria-pressed={hideResolved}
                className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors sm:px-3 ${
                  hideResolved
                    ? 'border-brass-600 bg-brass-100 text-velvet-900'
                    : 'border-pearl-400 bg-white text-ink-700 hover:bg-pearl-200/70'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${hideResolved ? 'bg-pine-700' : 'bg-pearl-400'}`}
                  aria-hidden="true"
                />
                <span>{hideResolved ? t.hideResolved : t.showAllStatuses}</span>
              </button>

              {user && (
                <button
                  type="button"
                  onClick={() => setOnlyMyReports((prev) => !prev)}
                  aria-pressed={onlyMyReports}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors sm:px-3 ${
                    onlyMyReports
                      ? 'border-velvet-900 bg-velvet-900 text-brass-300'
                      : 'border-pearl-400 bg-white text-ink-700 hover:bg-pearl-200/70'
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.myReportsFilter}</span>
                </button>
              )}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-9 bg-gradient-to-l from-pearl-100 via-pearl-100/80 to-transparent sm:hidden"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedReportId(null);
              setShowListDrawer((prev) => !prev);
            }}
            aria-expanded={showListDrawer}
            className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors sm:px-3 ${
              showListDrawer
                ? 'border-velvet-900 bg-velvet-900 text-brass-300'
                : 'border-pearl-400 bg-white text-velvet-900 hover:bg-pearl-200/70'
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
            <span>{t.listLabel}</span>
            <span className="font-mono tabular-nums">({filteredReports.length})</span>
          </button>
        </div>
      </div>

      {/* Bounded Map Workspace */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="relative min-h-0 flex-1">
          <MapContainer
            center={OHRID_CENTER}
            zoom={14}
            scrollWheelZoom
            className="z-10 h-full w-full"
          >
            <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />

            <MapResizeSync trigger={resizeKey} />

            <MapTapHandler
              hasOpenPanel={Boolean(selectedReport || quickPinCoords)}
              onDismissPanels={() => {
                setSelectedReportId(null);
                setQuickPinCoords(null);
              }}
              onDropQuickPin={setQuickPinCoords}
            />

            <MapFlyController
              targetCoords={flyTarget}
              onHandled={() => setFlyTarget(null)}
            />

            {positionedPins.map(({ report, displayLat, displayLng }) => {
              const isSelected = report.id === selectedReportId;
              return (
                <Marker
                  key={report.id}
                  position={[displayLat, displayLng]}
                  icon={createMarkerIcon(report.reportType, report.status, isSelected)}
                  title={report.title}
                  alt={report.title}
                  zIndexOffset={isSelected ? 500 : 0}
                  eventHandlers={{
                    click: (e) => {
                      L.DomEvent.stopPropagation(e);
                      handleSelectReport(report, { lat: displayLat, lng: displayLng });
                    },
                  }}
                />
              );
            })}

            {quickPinCoords && (
              <Marker
                position={[quickPinCoords.lat, quickPinCoords.lng]}
                icon={createQuickPinIcon()}
                ref={(instance) => {
                  quickPinMarkerRef.current = instance;
                }}
              >
                <Popup
                  eventHandlers={{
                    remove: () => setQuickPinCoords(null),
                  }}
                >
                  <div className="p-3 text-velvet-900">
                    <p className="font-mono text-[11px] text-ink-600 tabular-nums">
                      {quickPinCoords.lat.toFixed(5)}, {quickPinCoords.lng.toFixed(5)}
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const chosen = quickPinCoords;
                        setQuickPinCoords(null);
                        onOpenReportModal(chosen);
                      }}
                      className="mt-2 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded bg-velvet-900 px-3 text-xs font-semibold text-pearl-100 hover:bg-velvet-800"
                    >
                      <Plus className="h-3.5 w-3.5 text-brass-400" aria-hidden="true" />
                      <span>{t.newReportCta}</span>
                    </button>
                  </div>
                </Popup>
              </Marker>
            )}
          </MapContainer>

          {/* GPS Locate-Me Map Control */}
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locatingMe}
            aria-label={t.locateMeAria}
            title={t.locateMeAria}
            className="absolute left-[10px] top-[102px] z-[650] inline-flex h-11 w-11 items-center justify-center rounded border border-pearl-400 bg-pearl-50 text-velvet-900 shadow-sm transition-colors hover:bg-pearl-200 disabled:opacity-60"
          >
            {locatingMe ? (
              <Loader2 className="h-4 w-4 animate-spin text-brass-700" aria-hidden="true" />
            ) : (
              <LocateFixed className="h-4 w-4 text-velvet-900" aria-hidden="true" />
            )}
          </button>

          {loading && (
            <div className="absolute left-1/2 top-3 z-[650] -translate-x-1/2 rounded border border-pearl-400 bg-pearl-50 px-3.5 py-1.5 text-xs font-semibold text-velvet-900 shadow-sm">
              {t.loadingReports}
            </div>
          )}

          {/* Geometric Pin Legend */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 left-4 z-[640] hidden items-center gap-3 rounded border border-pearl-400/90 bg-pearl-50/95 px-3 py-1.5 text-[11px] font-semibold text-ink-700 shadow-sm sm:inline-flex"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rotate-45 bg-garnet-700" />
              {t.filterOutage}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-ochre-700" />
              {t.filterIssue}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] bg-cobalt-700" />
              {t.filterBusDelay}
            </span>
          </div>

          {/* Primary Map "+ File Report" Button (hidden on mobile while detail sheet is open so sheet stays uncluttered) */}
          <button
            type="button"
            onClick={() => onOpenReportModal()}
            className={`absolute bottom-6 right-4 z-[650] inline-flex min-h-[48px] items-center gap-2 rounded border border-brass-500/80 bg-velvet-900 px-4 text-xs font-bold uppercase tracking-[0.07em] text-pearl-100 shadow-[0_8px_24px_-4px_rgba(18,35,52,0.5)] transition-colors hover:bg-velvet-800 ${
              selectedReport ? 'hidden md:inline-flex' : ''
            }`}
          >
            <Plus className="h-4 w-4 text-brass-400" strokeWidth={2.5} aria-hidden="true" />
            {t.floatingReport}
          </button>
        </div>

        {/* Pearl Ivory Report Detail Sheet (replaces cramped Leaflet popups — works for pinned & unpinned reports) */}
        {selectedReport && (
          <ReportDetailSheet
            report={selectedReport}
            lang={lang}
            isPreviewMode={isPreviewMode}
            user={user}
            isSuperAdmin={isSuperAdmin}
            isConfirmed={confirmedIds.includes(selectedReport.id)}
            isSavingStatus={updatingId === selectedReport.id}
            onClose={() => setSelectedReportId(null)}
            onConfirm={(id) => void onConfirmReport(id)}
            onShare={onShareReport}
            onStatusChange={handleStatusChange}
            onEditReport={onEditReport}
            onDeleteReport={handleDeleteFromSheet}
            onRequireAuthForComment={onRequireAuthForComment}
            onCommentCountDelta={onCommentCountDelta}
            onNotify={onNotify}
          />
        )}

        {/* Bounded Pearl-Ivory Register Rail (List Drawer) */}
        {showListDrawer && !selectedReport && (
          <aside
            aria-label={t.allReportsTitle}
            className="absolute inset-y-0 right-0 z-[700] flex w-full flex-col border-l border-pearl-300 bg-pearl-100 shadow-xl md:static md:w-80 md:shadow-none lg:w-96"
          >
            <div className="flex items-center justify-between border-b border-pearl-300 bg-pearl-50 px-4 py-3">
              <div>
                <h2 className="font-serif text-lg font-medium text-velvet-900">
                  {onlyMyReports
                    ? t.myReportsFilter
                    : activeFilter === 'All'
                      ? t.allReportsTitle
                      : getFilterLabel(activeFilter, lang)}
                </h2>
                <p className="text-xs text-ink-600">
                  {t.reportsCount(filteredReports.length)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowListDrawer(false)}
                aria-label={t.close}
                className="inline-flex h-11 w-11 items-center justify-center rounded text-ink-600 hover:bg-pearl-200 hover:text-velvet-900"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 divide-y divide-pearl-300 overflow-y-auto">
              {filteredReports.length === 0 ? (
                <p className="p-6 text-center text-sm text-ink-600">
                  {t.noMatchingReports}
                </p>
              ) : (
                filteredReports.map((report) => {
                  const positioned = positionedPins.find((p) => p.report.id === report.id);
                  return (
                    <button
                      key={report.id}
                      type="button"
                      onClick={() =>
                        handleSelectReport(
                          report,
                          positioned
                            ? { lat: positioned.displayLat, lng: positioned.displayLng }
                            : undefined,
                        )
                      }
                      className="block w-full space-y-2 p-4 text-left transition-colors hover:bg-pearl-200/50"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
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

                      <h3 className="font-serif text-[17px] font-medium leading-snug text-velvet-900">
                        {report.title}
                      </h3>

                      {report.description && (
                        <p className="line-clamp-2 text-xs leading-relaxed text-ink-600">
                          {report.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs text-ink-500">
                        <span className="inline-flex items-center gap-3 font-mono text-[11px] tabular-nums">
                          <span>+{report.confirmations}</span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3 w-3 text-brass-700" aria-hidden="true" />
                            {report.commentCount ?? 0}
                          </span>
                          {report.authorName && (
                            <span className="font-sans text-ink-500">
                              · {t.reportedBy(report.authorName)}
                            </span>
                          )}
                        </span>

                        <span className="inline-flex items-center gap-1 font-semibold text-velvet-900">
                          <MapPin className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
                          {report.lat !== null && report.lng !== null ? t.locate : t.detailSheetTitle}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
