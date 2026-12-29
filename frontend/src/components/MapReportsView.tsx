import {
  type MutableRefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import {
  Bus,
  ExternalLink,
  List,
  Loader2,
  MapPin,
  Plus,
  X,
} from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { Report, ReportStatus, ReportType } from '../types';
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
  lang: Language;
  focusedReportId: number | null;
  onClearFocus: () => void;
  onUpdateStatus: (
    id: number,
    status: ReportStatus,
    previousStatus: ReportStatus,
  ) => Promise<void>;
  onOpenReportModal: (coords?: { lat: number; lng: number }) => void;
}

type FilterOption = 'All' | ReportType;

const FILTER_OPTIONS: FilterOption[] = ['All', 'Outage', 'Issue', 'BusDelay'];

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/**
 * Magnitude-ranked geometric SVG markers (Outage 36px garnet diamond > Delay 32px cobalt square > Issue 30px ochre circle).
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

function MapFlyController({
  targetReport,
  markerRefs,
  onHandled,
}: {
  targetReport: Report | null;
  markerRefs: MutableRefObject<Record<number, L.Marker | null>>;
  onHandled: () => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!targetReport || targetReport.lat === null || targetReport.lng === null) return;
    map.flyTo([targetReport.lat, targetReport.lng], 16, { duration: 0.65 });

    const timeoutId = window.setTimeout(() => {
      const marker = markerRefs.current[targetReport.id];
      marker?.openPopup();
      onHandled();
    }, 360);

    return () => window.clearTimeout(timeoutId);
  }, [map, targetReport, markerRefs, onHandled]);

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
          className="min-h-[38px] w-full rounded border border-pearl-400 bg-white px-2.5 text-xs font-semibold text-velvet-900 transition-colors hover:border-velvet-900 focus:border-velvet-900 focus:outline-none disabled:bg-pearl-200 disabled:text-ink-500"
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
              className="min-h-[34px] rounded bg-pine-700 px-2.5 text-xs font-semibold text-white hover:opacity-90"
            >
              {t.confirmResolveAction}
            </button>
            <button
              type="button"
              onClick={() => setPendingResolve(false)}
              className="min-h-[34px] rounded border border-pearl-400 bg-white px-2.5 text-xs font-semibold text-ink-700 hover:bg-pearl-200"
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
  updatingId,
  onStatusChange,
}: {
  report: Report;
  lang: Language;
  updatingId: number | null;
  onStatusChange: (id: number, status: ReportStatus, prevStatus: ReportStatus) => void;
}) {
  const t = TRANSLATIONS[lang];
  const isSaving = updatingId === report.id;

  return (
    <div className="p-4 text-velvet-900">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pr-9">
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

      {report.route && (
        <p className="mt-1 inline-flex items-center gap-1.5 rounded bg-cobalt-50 px-2 py-0.5 text-[11px] font-semibold text-cobalt-800">
          <Bus className="h-3 w-3" aria-hidden="true" />
          {report.route.origin} → {report.route.destination}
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

      <div className="mt-3 border-t border-pearl-300 pt-2.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor={`popup-status-${report.id}`}
            className="text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
          >
            {t.statusLabel}
          </label>
          <StatusBadge status={report.status} lang={lang} />
        </div>

        <StatusControl
          report={report}
          lang={lang}
          isSaving={isSaving}
          idPrefix="popup-status"
          onConfirmChange={onStatusChange}
        />
      </div>
    </div>
  );
}

export function MapReportsView({
  reports,
  loading,
  lang,
  focusedReportId,
  onClearFocus,
  onUpdateStatus,
  onOpenReportModal,
}: MapReportsViewProps) {
  const t = TRANSLATIONS[lang];
  const [activeFilter, setActiveFilter] = useState<FilterOption>('All');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [showListDrawer, setShowListDrawer] = useState(false);
  const [selectedReportForFly, setSelectedReportForFly] = useState<Report | null>(null);
  const markerRefs = useRef<Record<number, L.Marker | null>>({});

  const counts = useMemo(() => {
    const map: Record<FilterOption, number> = {
      All: reports.length,
      Outage: 0,
      Issue: 0,
      BusDelay: 0,
    };
    for (const r of reports) {
      map[r.reportType] += 1;
    }
    return map;
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (activeFilter === 'All') return reports;
    return reports.filter((r) => r.reportType === activeFilter);
  }, [reports, activeFilter]);

  const pinnedReports = useMemo(
    () => filteredReports.filter((r) => r.lat !== null && r.lng !== null),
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
    const match = reports.find((r) => r.id === focusedReportId);
    if (!match) return;

    if (activeFilter !== 'All' && activeFilter !== match.reportType) {
      setActiveFilter('All');
    }
    if (match.lat !== null && match.lng !== null) {
      setSelectedReportForFly(match);
    } else {
      setShowListDrawer(true);
      onClearFocus();
    }
  }, [focusedReportId, reports, activeFilter, onClearFocus]);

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

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      {/* Top Filter Bar */}
      <div className="shrink-0 z-20 border-b border-pearl-300 bg-pearl-100 px-3 py-2.5 sm:px-5">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
          <div
            role="group"
            aria-label="Filter reports by type"
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto sm:gap-2"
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
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded border px-2 text-[11px] font-semibold transition-colors sm:min-h-[40px] sm:gap-1.5 sm:px-3 sm:text-xs ${
                    isSelected
                      ? 'border-velvet-900 bg-velvet-900 text-white'
                      : 'border-pearl-400 bg-white text-velvet-900 hover:bg-pearl-200/70'
                  }`}
                >
                  {meta && meta.pinShape === 'diamond' && (
                    <span
                      className={`h-1.5 w-1.5 rotate-45 sm:h-2 sm:w-2 ${isSelected ? 'bg-brass-400' : meta.dotClass}`}
                      aria-hidden="true"
                    />
                  )}
                  {meta && meta.pinShape === 'circle' && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2 ${isSelected ? 'bg-brass-400' : meta.dotClass}`}
                      aria-hidden="true"
                    />
                  )}
                  {meta && meta.pinShape === 'square' && (
                    <span
                      className={`h-1.5 w-1.5 rounded-[2px] sm:h-2 sm:w-2 ${isSelected ? 'bg-brass-400' : meta.dotClass}`}
                      aria-hidden="true"
                    />
                  )}
                  <span>{getFilterLabel(option, lang)}</span>
                  <span
                    className={`rounded px-1 py-0.5 font-mono text-[10px] leading-none tabular-nums sm:px-1.5 sm:text-[11px] ${
                      isSelected ? 'bg-white/15 text-brass-300' : 'bg-pearl-200 text-ink-700'
                    }`}
                  >
                    {counts[option]}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowListDrawer((prev) => !prev)}
            aria-expanded={showListDrawer}
            className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded border px-2.5 text-[11px] font-semibold transition-colors sm:min-h-[40px] sm:gap-1.5 sm:px-3 sm:text-xs ${
              showListDrawer
                ? 'border-velvet-900 bg-velvet-900 text-brass-300'
                : 'border-pearl-400 bg-white text-velvet-900 hover:bg-pearl-200/70'
            }`}
          >
            <List className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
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

            <MapFlyController
              targetReport={selectedReportForFly}
              markerRefs={markerRefs}
              onHandled={() => {
                setSelectedReportForFly(null);
                onClearFocus();
              }}
            />

            {pinnedReports.map((report) => (
              <Marker
                key={`${report.id}-${report.status}`}
                position={[report.lat!, report.lng!]}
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
                    updatingId={updatingId}
                    onStatusChange={handleStatusChange}
                  />
                </Popup>
              </Marker>
            ))}
          </MapContainer>

          {loading && (
            <div className="absolute left-1/2 top-3 z-[650] -translate-x-1/2 rounded border border-pearl-400 bg-pearl-50 px-3.5 py-1.5 text-xs font-semibold text-velvet-900 shadow-sm">
              {t.loadingReports}
            </div>
          )}

          {/* Primary Map "+ Report" Button */}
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
            className="absolute inset-y-0 right-0 z-[700] flex w-full max-w-sm flex-col border-l border-pearl-300 bg-pearl-100 shadow-xl md:static md:w-80 md:shadow-none lg:w-96"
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
                filteredReports.map((report) => (
                  <div key={report.id} className="space-y-2.5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CategoryBadge
                        reportType={report.reportType}
                        category={report.category}
                        lang={lang}
                      />
                      <span className="font-mono text-xs text-ink-500">
                        {formatRelativeTime(report.createdAt, lang)}
                      </span>
                    </div>

                    <h3 className="font-serif text-[17px] font-medium leading-snug text-velvet-900">
                      {report.title}
                    </h3>

                    {report.description && (
                      <p className="text-xs leading-relaxed text-ink-600">
                        {report.description}
                      </p>
                    )}

                    <div className="flex items-start justify-between gap-2 pt-1">
                      <div className="min-w-[140px] flex-1">
                        <StatusControl
                          report={report}
                          lang={lang}
                          isSaving={updatingId === report.id}
                          idPrefix="drawer-status"
                          onConfirmChange={handleStatusChange}
                        />
                      </div>

                      {report.lat !== null && report.lng !== null ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReportForFly(report);
                            if (window.innerWidth < 768) {
                              setShowListDrawer(false);
                            }
                          }}
                          className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded border border-pearl-400 bg-white px-3 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/70"
                        >
                          <MapPin className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
                          {t.locate}
                        </button>
                      ) : (
                        <span className="pt-2 text-xs text-ink-500">{t.noMapPin}</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
