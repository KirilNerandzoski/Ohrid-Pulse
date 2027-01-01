import {
  type MutableRefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
  Bus,
  Check,
  ExternalLink,
  List,
  Loader2,
  LocateFixed,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Share2,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { localizeSeedReport } from '../data/previewSeed';
import { localizePlaceName } from '../i18n/ohridData';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { Report, ReportStatus, ReportType, User } from '../types';
import {
  getFilterLabel,
  getStatusOptions,
  OHRID_CENTER,
  REPORT_TYPE_META,
} from '../utils/categories';
import { formatRelativeTime } from '../utils/time';
import { CategoryBadge } from './CategoryBadge';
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
  onOpenComments: (report: Report) => void;
  onEditReport: (report: Report) => void;
  onDeleteReport: (id: number) => Promise<void>;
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

/**
 * Applies a subtle ~22m radial offset when 2+ reports share identical coordinates
 * (e.g., multiple bus delays pinned at Ohrid Main Bus Station) so every pin stays tappable.
 */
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

/**
 * Magnitude-ranked geometric SVG markers:
 * Outage = 36px garnet diamond > BusDelay = 32px cobalt square > Issue = 30px ochre circle.
 */
function createMarkerIcon(reportType: ReportType, status: ReportStatus): L.DivIcon {
  const meta = REPORT_TYPE_META[reportType];
  const size = meta.pinSize;
  const half = size / 2;
  const isResolved = status === 'Resolved';
  const opacity = isResolved ? '0.62' : '1';
  const shadow = 'filter:drop-shadow(0 3px 5px rgba(18,35,52,0.34));';

  const checkGlyph = `<path d="M11 16.2L14.2 19.4L20.5 12.8" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;

  let shapeSvg = '';
  if (meta.pinShape === 'diamond') {
    shapeSvg = `
      <rect x="6" y="6" width="20" height="20" rx="3" transform="rotate(45 16 16)" fill="${meta.pinColor}" stroke="#F8F6F1" stroke-width="2.2"/>
      ${isResolved ? checkGlyph : '<path d="M16 10.5v6.5M16 20.2h.01" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>'}
    `;
  } else if (meta.pinShape === 'square') {
    shapeSvg = `
      <rect x="4" y="4" width="24" height="24" rx="5" fill="${meta.pinColor}" stroke="#F8F6F1" stroke-width="2.2"/>
      ${isResolved ? checkGlyph : '<rect x="10.5" y="10.5" width="11" height="11" rx="2" fill="none" stroke="#FFFFFF" stroke-width="2.2"/>'}
    `;
  } else {
    shapeSvg = `
      <circle cx="16" cy="16" r="12" fill="${meta.pinColor}" stroke="#F8F6F1" stroke-width="2.2"/>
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
  targetReport,
  markerRefs,
  onHandled,
}: {
  targetReport: PositionedReport | null;
  markerRefs: MutableRefObject<Record<number, L.Marker | null>>;
  onHandled: () => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!targetReport) return;
    let cancelled = false;
    let timeoutId: number | null = null;

    map.whenReady(() => {
      if (cancelled) return;
      try {
        map.stop();
        map.setView([targetReport.displayLat, targetReport.displayLng], 16, {
          animate: true,
        });
      } catch {
        // Ignore transient Leaflet pane animation race on rapid tab mount
      }

      timeoutId = window.setTimeout(() => {
        if (cancelled) return;
        const marker = markerRefs.current[targetReport.report.id];
        marker?.openPopup();
        onHandled();
      }, 280);
    });

    return () => {
      cancelled = true;
      if (timeoutId !== null) window.clearTimeout(timeoutId);
    };
  }, [map, targetReport, markerRefs, onHandled]);

  return null;
}

function MapUserCenterController({
  userLocation,
  onHandled,
}: {
  userLocation: { lat: number; lng: number } | null;
  onHandled: () => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!userLocation) return;
    map.flyTo([userLocation.lat, userLocation.lng], 16, { duration: 0.65 });
    onHandled();
  }, [map, userLocation, onHandled]);

  return null;
}

function MapResizeSync({ trigger }: { trigger: boolean }) {
  const map = useMap();

  useEffect(() => {
    const id = window.setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 60);
    return () => window.clearTimeout(id);
  }, [map, trigger]);

  return null;
}

function MapTapToPinHandler({
  onTapMap,
}: {
  onTapMap: (coords: { lat: number; lng: number }) => void;
}) {
  useMapEvents({
    click(event) {
      onTapMap({
        lat: Number(event.latlng.lat.toFixed(6)),
        lng: Number(event.latlng.lng.toFixed(6)),
      });
    },
  });
  return null;
}

function StatusControl({
  report,
  lang,
  isSaving,
  idPrefix,
  onConfirmChange,
}: {
  report: Report;
  lang: Language;
  isSaving: boolean;
  idPrefix: string;
  onConfirmChange: (id: number, nextStatus: ReportStatus, prevStatus: ReportStatus) => void;
}) {
  const t = TRANSLATIONS[lang];
  const [pendingResolve, setPendingResolve] = useState(false);
  const options = getStatusOptions(lang);

  useEffect(() => {
    setPendingResolve(false);
  }, [report.status, report.id]);

  const handleSelect = (nextStatus: ReportStatus) => {
    if (nextStatus === report.status) return;
    if (nextStatus === 'Resolved' && report.status !== 'Resolved') {
      setPendingResolve(true);
      return;
    }
    onConfirmChange(report.id, nextStatus, report.status);
  };

  return (
    <div className="space-y-2">
      <div className="relative">
        <select
          id={`${idPrefix}-${report.id}`}
          aria-label={`${t.statusLabel}: ${report.title}`}
          value={pendingResolve ? 'Resolved' : report.status}
          disabled={isSaving}
          onChange={(e) => handleSelect(e.target.value as ReportStatus)}
          className="min-h-[42px] w-full rounded border border-pearl-400 bg-white px-3 py-2 text-xs font-semibold leading-snug text-velvet-900 transition-colors hover:border-velvet-900 focus:border-velvet-900 focus:outline-none disabled:bg-pearl-200 disabled:text-ink-500"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {isSaving && (
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 bg-white pl-1 text-velvet-900">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          </span>
        )}
      </div>

      {pendingResolve && (
        <div className="rounded border border-pine-200 bg-pine-50 p-2.5 text-xs text-velvet-900">
          <p className="font-semibold">{t.confirmResolvePrompt}</p>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPendingResolve(false);
                onConfirmChange(report.id, 'Resolved', report.status);
              }}
              className="min-h-[40px] rounded bg-pine-700 px-3 text-xs font-semibold text-white hover:opacity-90"
            >
              {t.confirmResolveAction}
            </button>
            <button
              type="button"
              onClick={() => setPendingResolve(false)}
              className="min-h-[40px] rounded border border-pearl-400 bg-white px-3 text-xs font-semibold text-ink-700 hover:bg-pearl-200"
            >
              {t.cancelAction}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReportPopupCard({
  report,
  lang,
  user,
  isSuperAdmin,
  isConfirmed,
  updatingId,
  onStatusChange,
  onConfirm,
  onShare,
  onOpenComments,
  onEditReport,
  onDeleteReport,
}: {
  report: Report;
  lang: Language;
  user: User | null;
  isSuperAdmin: boolean;
  isConfirmed: boolean;
  updatingId: number | null;
  onStatusChange: (id: number, status: ReportStatus, prevStatus: ReportStatus) => void;
  onConfirm: (id: number) => void;
  onShare: (report: Report) => void;
  onOpenComments: (report: Report) => void;
  onEditReport: (report: Report) => void;
  onDeleteReport: (id: number) => Promise<void>;
}) {
  const t = TRANSLATIONS[lang];
  const isSaving = updatingId === report.id;
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const canManage =
    isSuperAdmin || (Boolean(user) && report.authorId != null && report.authorId === user?.id);

  return (
    <div className="p-4 text-velvet-900">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pr-10">
        <CategoryBadge
          reportType={report.reportType}
          category={report.category}
          lang={lang}
        />
        <span className="font-mono text-[11px] text-ink-500">
          {formatRelativeTime(report.createdAt, lang)}
        </span>
      </div>

      <h3 className="mt-2 font-serif text-[18px] font-medium leading-snug text-velvet-900">
        {report.title}
      </h3>

      {report.authorName && (
        <p className="mt-0.5 text-[11px] font-medium text-ink-500">
          {t.reportedBy(report.authorName)}
        </p>
      )}

      {report.route && (
        <p className="mt-1 inline-flex items-center gap-1.5 rounded bg-cobalt-50 px-2 py-0.5 text-[11px] font-semibold text-cobalt-800">
          <Bus className="h-3 w-3" aria-hidden="true" />
          {localizePlaceName(report.route.origin, lang)} →{' '}
          {localizePlaceName(report.route.destination, lang)}
        </p>
      )}

      {report.description && (
        <p className="mt-1.5 text-xs leading-relaxed text-ink-600">
          {report.description}
        </p>
      )}

      {report.photoUrl && (
        <a
          href={report.photoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2.5 block overflow-hidden rounded border border-pearl-300 bg-pearl-100"
        >
          <img
            src={report.photoUrl}
            alt={report.title}
            loading="lazy"
            className="h-28 w-full object-cover"
            onError={(e) => {
              (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
            }}
          />
          <span className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-velvet-900">
            {t.viewAttachedPhoto}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </span>
        </a>
      )}

      {/* Community Verification, Comments & Share */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-pearl-300 pt-2.5">
        {report.status !== 'Resolved' && (
          <button
            type="button"
            disabled={isConfirmed}
            onClick={() => onConfirm(report.id)}
            className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors ${
              isConfirmed
                ? 'border-pine-200 bg-pine-50 text-pine-700'
                : 'border-pearl-400 bg-white text-velvet-900 hover:border-velvet-900'
            }`}
          >
            {isConfirmed ? (
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ThumbsUp className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
            )}
            <span>{isConfirmed ? t.confirmedActive : t.confirmStillActive}</span>
            <span className="font-mono text-[11px] tabular-nums">({report.confirmations})</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenComments(report)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-pearl-400 bg-white px-2.5 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/70"
        >
          <MessageSquare className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
          <span>{t.commentsLabel}</span>
          <span className="font-mono text-[11px] tabular-nums">({report.commentCount ?? 0})</span>
        </button>

        <button
          type="button"
          onClick={() => onShare(report)}
          aria-label={`${t.shareLabel}: ${report.title}`}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded border border-pearl-400 bg-white px-2.5 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/70"
        >
          <Share2 className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
        </button>
      </div>

      {/* Owner / SuperAdmin Edit & Delete Controls */}
      {canManage && (
        <div className="mt-2 border-t border-pearl-300 pt-2">
          {confirmingDelete ? (
            <div className="rounded border border-garnet-200 bg-garnet-50 p-2 text-xs text-velvet-900">
              <p className="font-semibold text-garnet-800">{t.confirmDeleteReportPrompt}</p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={async (e) => {
                    e.stopPropagation();
                    setDeleting(true);
                    try {
                      await onDeleteReport(report.id);
                    } finally {
                      setDeleting(false);
                      setConfirmingDelete(false);
                    }
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded bg-garnet-700 px-2.5 font-semibold text-white hover:bg-garnet-800 disabled:opacity-60"
                >
                  {deleting && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
                  {t.confirmDeleteAction}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmingDelete(false)}
                  className="min-h-[38px] rounded border border-pearl-400 bg-white px-2.5 font-semibold text-ink-700 hover:bg-pearl-200"
                >
                  {t.cancelAction}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onEditReport(report)}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded border border-pearl-400 bg-white px-2.5 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/70"
              >
                <Pencil className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
                {t.editReportBtn}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded border border-garnet-200 bg-garnet-50 px-2.5 text-xs font-semibold text-garnet-800 hover:bg-garnet-200/40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.deleteReportBtn}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="mt-2.5 border-t border-pearl-300 pt-2.5">
        <div className="flex items-center justify-between gap-2">
          {isSuperAdmin ? (
            <label
              htmlFor={`popup-status-${report.id}`}
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.statusLabel}
            </label>
          ) : (
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700">
              {t.statusLabel}
            </span>
          )}
          <StatusBadge status={report.status} lang={lang} />
        </div>

        {isSuperAdmin && (
          <div className="mt-2">
            <StatusControl
              report={report}
              lang={lang}
              isSaving={isSaving}
              idPrefix="popup-status"
              onConfirmChange={onStatusChange}
            />
          </div>
        )}
      </div>
    </div>
  );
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
  onOpenComments,
  onEditReport,
  onDeleteReport,
  onNotify,
  onOpenReportModal,
}: MapReportsViewProps) {
  const t = TRANSLATIONS[lang];
  const [activeFilter, setActiveFilter] = useState<FilterOption>('All');
  const [hideResolved, setHideResolved] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [showListDrawer, setShowListDrawer] = useState(false);
  const [selectedReportForFly, setSelectedReportForFly] =
    useState<PositionedReport | null>(null);
  const [quickPinCoords, setQuickPinCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [locatingMe, setLocatingMe] = useState(false);
  const [userLocationTarget, setUserLocationTarget] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const markerRefs = useRef<Record<number, L.Marker | null>>({});
  const quickPinMarkerRef = useRef<L.Marker | null>(null);

  // Auto-open quick-pin popup when user taps the map
  useEffect(() => {
    if (!quickPinCoords) return;
    const id = window.setTimeout(() => {
      quickPinMarkerRef.current?.openPopup();
    }, 60);
    return () => window.clearTimeout(id);
  }, [quickPinCoords]);

  // Localized copy of reports (recomputed when lang or live minute clock updates; strictly guarded on preview mode)
  const localizedReports = useMemo(() => {
    void clockTime;
    return reports.map((r) => localizeSeedReport(r, lang, isPreviewMode));
  }, [reports, lang, clockTime, isPreviewMode]);

  const statusFilteredReports = useMemo(() => {
    if (!hideResolved) return localizedReports;
    return localizedReports.filter((r) => r.status !== 'Resolved');
  }, [localizedReports, hideResolved]);

  const counts = useMemo(() => {
    const map: Record<FilterOption, number> = {
      All: statusFilteredReports.length,
      Outage: 0,
      Issue: 0,
      BusDelay: 0,
    };
    for (const r of statusFilteredReports) {
      map[r.reportType] += 1;
    }
    return map;
  }, [statusFilteredReports]);

  const filteredReports = useMemo(() => {
    if (activeFilter === 'All') return statusFilteredReports;
    return statusFilteredReports.filter((r) => r.reportType === activeFilter);
  }, [statusFilteredReports, activeFilter]);

  const positionedPins = useMemo(
    () => spreadOverlappingPins(filteredReports),
    [filteredReports],
  );

  useEffect(() => {
    if (!showListDrawer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowListDrawer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showListDrawer]);

  useEffect(() => {
    if (!focusedReportId) return;
    const match = localizedReports.find((r) => r.id === focusedReportId);
    if (!match) return;

    if (hideResolved && match.status === 'Resolved') {
      setHideResolved(false);
    }
    if (activeFilter !== 'All' && activeFilter !== match.reportType) {
      setActiveFilter('All');
    }
    if (match.lat !== null && match.lng !== null) {
      const positioned = positionedPins.find((p) => p.report.id === match.id);
      setSelectedReportForFly(
        positioned ?? {
          report: match,
          displayLat: match.lat,
          displayLng: match.lng,
        },
      );
    } else {
      setShowListDrawer(true);
      onClearFocus();
    }
  }, [focusedReportId, localizedReports, activeFilter, hideResolved, positionedPins, onClearFocus]);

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

  const handleLocateMe = () => {
    if (locatingMe) return;
    if (!navigator.geolocation) {
      onNotify(t.geoUnavailable);
      return;
    }
    setLocatingMe(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocationTarget({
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

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      {/* Top Filter Bar */}
      <div className="shrink-0 z-20 border-b border-pearl-300 bg-pearl-100 px-3 py-2 sm:px-5">
        <div className="flex items-center justify-between gap-2">
          {/* Scrollable filter row with subtle right edge fade cue on narrow screens */}
          <div className="relative min-w-0 flex-1">
            <div
              role="group"
              aria-label={t.filterReportsAria}
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pr-6 sm:gap-2 sm:pr-0"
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
                    className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors sm:px-3 ${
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

              {/* Hide Resolved / Open Only Toggle */}
              <button
                type="button"
                onClick={() => setHideResolved((prev) => !prev)}
                aria-pressed={hideResolved}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors sm:px-3 ${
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
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-pearl-100 to-transparent sm:hidden"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowListDrawer((prev) => !prev)}
            aria-expanded={showListDrawer}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors sm:px-3 ${
              showListDrawer
                ? 'border-velvet-900 bg-velvet-900 text-brass-300'
                : 'border-pearl-400 bg-white text-velvet-900 hover:bg-pearl-200/70'
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.listLabel}</span>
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

            <MapResizeSync trigger={showListDrawer} />

            <MapTapToPinHandler onTapMap={setQuickPinCoords} />

            <MapFlyController
              targetReport={selectedReportForFly}
              markerRefs={markerRefs}
              onHandled={() => {
                setSelectedReportForFly(null);
                onClearFocus();
              }}
            />

            <MapUserCenterController
              userLocation={userLocationTarget}
              onHandled={() => setUserLocationTarget(null)}
            />

            {positionedPins.map(({ report, displayLat, displayLng }) => (
              <Marker
                key={`${report.id}-${report.status}-${report.confirmations}-${report.title}-${lang}`}
                position={[displayLat, displayLng]}
                icon={createMarkerIcon(report.reportType, report.status)}
                title={report.title}
                alt={report.title}
                ref={(instance) => {
                  markerRefs.current[report.id] = instance;
                }}
              >
                <Popup>
                  <ReportPopupCard
                    report={report}
                    lang={lang}
                    user={user}
                    isSuperAdmin={isSuperAdmin}
                    isConfirmed={confirmedIds.includes(report.id)}
                    updatingId={updatingId}
                    onStatusChange={handleStatusChange}
                    onConfirm={(id) => void onConfirmReport(id)}
                    onShare={onShareReport}
                    onOpenComments={onOpenComments}
                    onEditReport={onEditReport}
                    onDeleteReport={onDeleteReport}
                  />
                </Popup>
              </Marker>
            ))}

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
                      onClick={() => {
                        const chosen = quickPinCoords;
                        setQuickPinCoords(null);
                        onOpenReportModal(chosen);
                      }}
                      className="mt-2 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded bg-velvet-900 px-3 text-xs font-semibold text-pearl-100 hover:bg-velvet-800"
                    >
                      <Plus className="h-3.5 w-3.5 text-brass-400" aria-hidden="true" />
                      <span>{t.newReportCta}</span>
                    </button>
                  </div>
                </Popup>
              </Marker>
            )}
          </MapContainer>

          {/* GPS Locate-Me Map Control (aligned directly beneath Leaflet zoom controls) */}
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locatingMe}
            aria-label={t.locateMeAria}
            title={t.locateMeAria}
            className="absolute left-[10px] top-[102px] z-[650] inline-flex h-10 w-10 items-center justify-center rounded border border-pearl-400 bg-pearl-50 text-velvet-900 shadow-sm transition-colors hover:bg-pearl-200 disabled:opacity-60"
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

          {/* Subtle Geometric Shape Legend (Desktop/Tablet) */}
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

          {/* Primary Map "+ File Report" Button */}
          <button
            type="button"
            onClick={() => onOpenReportModal()}
            className="absolute bottom-6 right-4 z-[650] inline-flex min-h-[48px] items-center gap-2 rounded border border-brass-500/80 bg-velvet-900 px-4 text-xs font-bold uppercase tracking-[0.07em] text-pearl-100 shadow-[0_8px_24px_-4px_rgba(18,35,52,0.5)] transition-colors hover:bg-velvet-800"
          >
            <Plus className="h-4 w-4 text-brass-400" strokeWidth={2.5} aria-hidden="true" />
            {t.floatingReport}
          </button>
        </div>

        {/* Bounded Pearl-Ivory Register Rail */}
        {showListDrawer && (
          <aside
            aria-label={t.allReportsTitle}
            className="absolute inset-y-0 right-0 z-[700] flex w-full flex-col border-l border-pearl-300 bg-pearl-100 shadow-xl md:static md:w-80 md:shadow-none lg:w-96"
          >
            <div className="flex items-center justify-between border-b border-pearl-300 bg-pearl-50 px-4 py-3">
              <div>
                <h2 className="font-serif text-lg font-medium text-velvet-900">
                  {activeFilter === 'All'
                    ? t.allReportsTitle
                    : `${getFilterLabel(activeFilter, lang)}`}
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
                  const isConfirmed = confirmedIds.includes(report.id);
                  const positioned = positionedPins.find((p) => p.report.id === report.id);
                  return (
                    <div key={report.id} className="space-y-2.5 p-4">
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

                      {report.authorName && (
                        <p className="text-[11px] font-medium text-ink-500">
                          {t.reportedBy(report.authorName)}
                        </p>
                      )}

                      {report.description && (
                        <p className="text-xs leading-relaxed text-ink-600">
                          {report.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        {report.status !== 'Resolved' && (
                          <button
                            type="button"
                            disabled={isConfirmed}
                            onClick={() => void onConfirmReport(report.id)}
                            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors ${
                              isConfirmed
                                ? 'border-pine-200 bg-pine-50 text-pine-700'
                                : 'border-pearl-400 bg-white text-velvet-900 hover:border-velvet-900'
                            }`}
                          >
                            {isConfirmed ? (
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ThumbsUp
                                className="h-3.5 w-3.5 text-brass-700"
                                aria-hidden="true"
                              />
                            )}
                            <span>{isConfirmed ? t.confirmedActive : t.confirmStillActive}</span>
                            <span className="font-mono text-[11px] tabular-nums">
                              ({report.confirmations})
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenComments(report)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-pearl-400 bg-white px-2.5 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/70"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
                          <span>{t.commentsLabel}</span>
                          <span className="font-mono text-[11px] tabular-nums">
                            ({report.commentCount ?? 0})
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onShareReport(report)}
                          aria-label={`${t.shareLabel}: ${report.title}`}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-pearl-400 bg-white px-2.5 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/70"
                        >
                          <Share2 className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
                          <span>{t.shareLabel}</span>
                        </button>
                      </div>

                      <div className="flex items-start justify-between gap-2 pt-1">
                        {isSuperAdmin && (
                          <div className="min-w-[140px] flex-1">
                            <StatusControl
                              report={report}
                              lang={lang}
                              isSaving={updatingId === report.id}
                              idPrefix="drawer-status"
                              onConfirmChange={handleStatusChange}
                            />
                          </div>
                        )}

                        {report.lat !== null && report.lng !== null ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedReportForFly(
                                positioned ?? {
                                  report,
                                  displayLat: report.lat!,
                                  displayLng: report.lng!,
                                },
                              );
                              if (window.innerWidth < 768) {
                                setShowListDrawer(false);
                              }
                            }}
                            className="inline-flex min-h-[42px] shrink-0 items-center gap-1 rounded border border-pearl-400 bg-white px-3 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/70"
                          >
                            <MapPin
                              className="h-3.5 w-3.5 text-brass-700"
                              aria-hidden="true"
                            />
                            {t.locate}
                          </button>
                        ) : (
                          <span className="pt-2.5 text-xs text-ink-500">{t.noMapPin}</span>
                        )}
                      </div>
                    </div>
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
