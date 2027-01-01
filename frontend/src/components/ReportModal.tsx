import { type ChangeEvent, type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  LocateFixed,
  MapPin,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { processReportPhoto } from '../api/storage';
import { localizePlaceName } from '../i18n/ohridData';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { BusRoute, CreateReportPayload, ReportType } from '../types';
import {
  CATEGORIES_BY_TYPE,
  getCategoryLabel,
  getFilterLabel,
  OHRID_CENTER,
  OHRID_NEIGHBORHOODS,
  REPORT_TYPE_META,
} from '../utils/categories';
import { localizeError } from '../utils/errors';

const REPORT_DRAFT_KEY = 'ohrid-pulse:report-draft';

interface SavedDraft {
  reportType: ReportType;
  category: string;
  title: string;
  description: string;
  routeId: string;
}

function readReportDraft(): SavedDraft | null {
  try {
    const raw = window.sessionStorage.getItem(REPORT_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDraft>;
    if (parsed && (parsed.title || parsed.description)) {
      return {
        reportType: parsed.reportType ?? 'Issue',
        category: parsed.category ?? CATEGORIES_BY_TYPE.Issue[0],
        title: parsed.title ?? '',
        description: parsed.description ?? '',
        routeId: parsed.routeId ?? '',
      };
    }
  } catch {
    // Ignore storage read failures
  }
  return null;
}

function clearReportDraft(): void {
  try {
    window.sessionStorage.removeItem(REPORT_DRAFT_KEY);
  } catch {
    // Ignore storage failures
  }
}

interface ReportModalProps {
  isOpen: boolean;
  lang: Language;
  initialCoords?: { lat: number; lng: number } | null;
  routes: BusRoute[];
  onClose: () => void;
  onSubmit: (payload: CreateReportPayload) => Promise<void>;
}

const REPORT_TYPES: ReportType[] = ['Issue', 'Outage', 'BusDelay'];
const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

/**
 * Draft pin matches the triple-redundant map pin shapes (diamond/square/circle).
 */
function createDraftPinIcon(type: ReportType): L.DivIcon {
  const meta = REPORT_TYPE_META[type];
  const shadow = 'filter:drop-shadow(0 2px 4px rgba(18,35,52,0.36));';
  let shape = '';
  if (meta.pinShape === 'diamond') {
    shape = `<rect x="6" y="6" width="18" height="18" rx="2.5" transform="rotate(45 15 15)" fill="${meta.pinColor}" stroke="#F8F6F1" stroke-width="2.2"/><path d="M15 10v6M15 19.2h.01" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>`;
  } else if (meta.pinShape === 'square') {
    shape = `<rect x="4" y="4" width="22" height="22" rx="4.5" fill="${meta.pinColor}" stroke="#F8F6F1" stroke-width="2.2"/><rect x="10" y="10" width="10" height="10" rx="1.8" fill="none" stroke="#FFFFFF" stroke-width="2"/>`;
  } else {
    shape = `<circle cx="15" cy="15" r="11" fill="${meta.pinColor}" stroke="#F8F6F1" stroke-width="2.2"/><circle cx="15" cy="15" r="3.8" fill="#FFFFFF"/>`;
  }
  return L.divIcon({
    className: 'ohrid-marker-pin',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30" style="${shadow}">${shape}</svg>`,
  });
}

function CoordinatePickerController({
  coords,
  onSelect,
}: {
  coords: { lat: number; lng: number } | null;
  onSelect: (coords: { lat: number; lng: number }) => void;
}) {
  const map = useMap();

  useMapEvents({
    click(event) {
      onSelect({
        lat: Number(event.latlng.lat.toFixed(6)),
        lng: Number(event.latlng.lng.toFixed(6)),
      });
    },
  });

  useEffect(() => {
    if (coords) {
      map.setView([coords.lat, coords.lng], Math.max(map.getZoom(), 15), {
        animate: true,
      });
    }
  }, [coords, map]);

  return null;
}

function coordsDiffer(
  a: { lat: number; lng: number } | null,
  b: { lat: number; lng: number } | null,
): boolean {
  if (!a && !b) return false;
  if (!a || !b) return true;
  return Math.abs(a.lat - b.lat) > 0.00001 || Math.abs(a.lng - b.lng) > 0.00001;
}

export function ReportModal({
  isOpen,
  lang,
  initialCoords,
  routes,
  onClose,
  onSubmit,
}: ReportModalProps) {
  const t = TRANSLATIONS[lang];
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoSectionRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const [reportType, setReportType] = useState<ReportType>('Issue');
  const [category, setCategory] = useState<string>(CATEGORIES_BY_TYPE.Issue[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showPhotoSection, setShowPhotoSection] = useState(false);
  const [showUrlFallback, setShowUrlFallback] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoSizeKb, setPhotoSizeKb] = useState<number | null>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [routeId, setRouteId] = useState<string>('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initialCoords ?? null,
  );
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const [titleError, setTitleError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isDirty = Boolean(
    title.trim() ||
      description.trim() ||
      photoUrl.trim() ||
      coordsDiffer(coords, initialCoords ?? null),
  );

  useEffect(() => {
    if (!isOpen) return;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    const draft = readReportDraft();
    setReportType(draft?.reportType ?? 'Issue');
    setCategory(draft?.category ?? CATEGORIES_BY_TYPE.Issue[0]);
    setTitle(draft?.title ?? '');
    setDescription(draft?.description ?? '');
    setShowPhotoSection(false);
    setShowUrlFallback(false);
    setPhotoUrl('');
    setPhotoSizeKb(null);
    setProcessingPhoto(false);
    setRouteId(draft?.routeId ?? '');
    setCoords(initialCoords ?? null);
    setGeoError(null);
    setTitleError(null);
    setPhotoError(null);
    setSubmitError(null);
    setConfirmDiscard(false);

    const frame = window.requestAnimationFrame(() => {
      titleInputRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      previouslyFocusedRef.current?.focus();
    };
  }, [isOpen, initialCoords]);

  // Persist typed draft to sessionStorage so refresh/app-switch never loses citizen input
  useEffect(() => {
    if (!isOpen) return;
    try {
      if (title.trim() || description.trim()) {
        const draft: SavedDraft = { reportType, category, title, description, routeId };
        window.sessionStorage.setItem(REPORT_DRAFT_KEY, JSON.stringify(draft));
      } else {
        window.sessionStorage.removeItem(REPORT_DRAFT_KEY);
      }
    } catch {
      // Ignore storage failures
    }
  }, [isOpen, reportType, category, title, description, routeId]);

  const requestClose = useCallback(() => {
    if (submitting || processingPhoto) return;
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  }, [submitting, processingPhoto, isDirty, confirmDiscard, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]):not([type="file"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, requestClose]);

  if (!isOpen) return null;

  const availableCategories = CATEGORIES_BY_TYPE[reportType];

  const handleTypeChange = (nextType: ReportType) => {
    setReportType(nextType);
    setCategory(CATEGORIES_BY_TYPE[nextType][0]);
    if (nextType !== 'BusDelay') {
      setRouteId('');
    }
  };

  const handleTogglePhotoSection = () => {
    setShowPhotoSection((prev) => {
      const next = !prev;
      if (next) {
        window.requestAnimationFrame(() => {
          photoSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
          });
        });
      }
      return next;
    });
  };

  const handleFilePicked = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setProcessingPhoto(true);
    try {
      const processed = await processReportPhoto(file);
      setPhotoUrl(processed.photoUrl);
      setPhotoSizeKb(processed.sizeKb);
      setShowUrlFallback(false);
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : t.submitFailedFallback,
      );
    } finally {
      setProcessingPhoto(false);
      // Reset file input so selecting the same file again fires onChange
      e.target.value = '';
    }
  };

  const handleClearPhoto = () => {
    setPhotoUrl('');
    setPhotoSizeKb(null);
    setPhotoError(null);
  };

  const handleUseMyLocation = () => {
    setGeoError(null);
    if (!navigator.geolocation) {
      setGeoError(t.geoUnavailable);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocating(false);
      },
      () => {
        setGeoError(t.geoDenied);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTitleError(null);
    setPhotoError(null);
    setSubmitError(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setTitleError(t.titleError);
      titleInputRef.current?.focus();
      return;
    }

    const trimmedPhoto = photoUrl.trim();
    const isValidPhoto =
      !trimmedPhoto ||
      /^https?:\/\/.+/i.test(trimmedPhoto) ||
      /^data:image\/(jpeg|png|webp);base64,/i.test(trimmedPhoto);
    if (!isValidPhoto) {
      setPhotoError(t.photoUrlError);
      setShowPhotoSection(true);
      setShowUrlFallback(true);
      photoInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        reportType,
        category,
        title: trimmedTitle,
        description: description.trim() || null,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        routeId: reportType === 'BusDelay' && routeId ? Number(routeId) : null,
        photoUrl: trimmedPhoto || null,
      });
      clearReportDraft();
      onClose();
    } catch (err) {
      setSubmitError(localizeError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  const titlePlaceholder =
    reportType === 'Outage'
      ? t.titlePlaceholderOutage
      : reportType === 'BusDelay'
        ? t.titlePlaceholderDelay
        : t.titlePlaceholderIssue;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-velvet-950/60 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        ref={dialogRef}
        className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-lg border border-brass-600/60 bg-pearl-100 shadow-2xl sm:rounded-md"
      >
        {/* Midnight Velvet Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-brass-600/70 bg-velvet-900 px-5 py-4 text-pearl-100">
          <div>
            <h2 id="report-modal-title" className="font-serif text-xl font-medium text-white">
              {t.reportModalTitle}
            </h2>
            <p className="mt-0.5 text-xs text-velvet-mist">{t.reportModalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={submitting || processingPhoto}
            aria-label={t.close}
            className="inline-flex h-11 w-11 items-center justify-center rounded text-velvet-mist hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {confirmDiscard && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-garnet-200 bg-garnet-50 px-5 py-2.5 text-xs text-velvet-900">
            <span className="font-semibold">{t.discardPrompt}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="min-h-[40px] rounded border border-pearl-400 bg-white px-3 font-semibold text-velvet-900 hover:bg-pearl-200"
              >
                {t.keepEditing}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearReportDraft();
                  onClose();
                }}
                className="min-h-[40px] rounded bg-garnet-700 px-3 font-semibold text-white hover:bg-garnet-800"
              >
                {t.discardDraft}
              </button>
            </div>
          </div>
        )}

        <form
          id="city-report-form"
          noValidate
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
        >
          {submitError && (
            <div
              role="alert"
              className="rounded border border-garnet-200 bg-garnet-50 px-3.5 py-2.5 text-xs font-semibold text-garnet-800"
            >
              {submitError}
            </div>
          )}

          {/* Type Selector */}
          <div>
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700">
              {t.reportTypeField}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {REPORT_TYPES.map((type) => {
                const meta = REPORT_TYPE_META[type];
                const isSelected = reportType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleTypeChange(type)}
                    aria-pressed={isSelected}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded border px-2.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'border-velvet-900 bg-velvet-900 text-white'
                        : 'border-pearl-400 bg-white text-ink-700 hover:bg-pearl-200/70'
                    }`}
                  >
                    {meta.pinShape === 'diamond' && (
                      <span
                        className={`h-2 w-2 rotate-45 ${isSelected ? 'bg-brass-400' : meta.dotClass}`}
                        aria-hidden="true"
                      />
                    )}
                    {meta.pinShape === 'circle' && (
                      <span
                        className={`h-2 w-2 rounded-full ${isSelected ? 'bg-brass-400' : meta.dotClass}`}
                        aria-hidden="true"
                      />
                    )}
                    {meta.pinShape === 'square' && (
                      <span
                        className={`h-2 w-2 rounded-[2px] ${isSelected ? 'bg-brass-400' : meta.dotClass}`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{getFilterLabel(type, lang)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category + Optional Route */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className={reportType === 'BusDelay' && routes.length > 0 ? '' : 'sm:col-span-2'}>
              <label
                htmlFor="report-category"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
              >
                {t.categoryField}
              </label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-[44px] w-full rounded border border-pearl-400 bg-white px-3 py-2.5 text-sm font-medium leading-snug text-velvet-900 focus:border-velvet-900 focus:outline-none"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {getCategoryLabel(cat, lang)}
                  </option>
                ))}
              </select>
            </div>

            {reportType === 'BusDelay' && routes.length > 0 && (
              <div>
                <label
                  htmlFor="report-route"
                  className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
                >
                  {t.routeField}
                </label>
                <select
                  id="report-route"
                  value={routeId}
                  onChange={(e) => setRouteId(e.target.value)}
                  className="min-h-[44px] w-full rounded border border-pearl-400 bg-white px-3 py-2.5 text-sm font-medium leading-snug text-velvet-900 focus:border-velvet-900 focus:outline-none"
                >
                  <option value="">{t.routeSelectPlaceholder}</option>
                  {routes.map((route) => (
                    <option key={route.id} value={route.id}>
                      {localizePlaceName(route.origin, lang)} →{' '}
                      {localizePlaceName(route.destination, lang)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="report-title"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.titleField} <span className="text-garnet-700">*</span>
            </label>
            <input
              ref={titleInputRef}
              id="report-title"
              type="text"
              maxLength={150}
              value={title}
              aria-invalid={Boolean(titleError)}
              aria-describedby={titleError ? 'report-title-error' : undefined}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError(null);
              }}
              placeholder={titlePlaceholder}
              className={`min-h-[42px] w-full rounded border bg-white px-3 text-sm text-velvet-900 placeholder:text-ink-500 focus:outline-none ${
                titleError
                  ? 'border-garnet-700 focus:border-garnet-700'
                  : 'border-pearl-400 focus:border-velvet-900'
              }`}
            />
            {titleError && (
              <p
                id="report-title-error"
                role="alert"
                className="mt-1 text-xs font-semibold text-garnet-700"
              >
                {titleError}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="report-description"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.detailsField}
            </label>
            <textarea
              id="report-description"
              rows={2}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.detailsPlaceholder}
              className="w-full rounded border border-pearl-400 bg-white px-3 py-2 text-sm text-velvet-900 placeholder:text-ink-500 focus:border-velvet-900 focus:outline-none"
            />
          </div>

          {/* Location Picker */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {t.locationField}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={locating}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-pearl-400 bg-white px-3 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/70 disabled:opacity-60"
                >
                  {locating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <LocateFixed className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
                  )}
                  {locating ? t.locating : t.useMyLocation}
                </button>

                {coords && (
                  <button
                    type="button"
                    onClick={() => setCoords(null)}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded px-2.5 text-xs font-semibold text-ink-600 hover:bg-pearl-200 hover:text-garnet-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.clearPin}
                  </button>
                )}
              </div>
            </div>

            {geoError && (
              <p role="alert" className="text-xs font-medium text-garnet-700">
                {geoError}
              </p>
            )}

            <div className="flex flex-wrap gap-1.5">
              {OHRID_NEIGHBORHOODS.map((spot) => {
                const isSelected =
                  coords !== null &&
                  Math.abs(coords.lat - spot.lat) < 0.0002 &&
                  Math.abs(coords.lng - spot.lng) < 0.0002;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setCoords({ lat: spot.lat, lng: spot.lng })}
                    className={`min-h-[40px] rounded border px-3 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-velvet-900 bg-velvet-900 text-brass-300'
                        : 'border-pearl-400 bg-white text-ink-700 hover:bg-pearl-200/70'
                    }`}
                  >
                    {lang === 'mk' ? spot.labelMk : spot.labelEn}
                  </button>
                );
              })}
            </div>

            <div className="h-36 overflow-hidden rounded border border-pearl-400">
              <MapContainer
                center={coords ? [coords.lat, coords.lng] : OHRID_CENTER}
                zoom={14}
                scrollWheelZoom={false}
                className="h-full w-full"
              >
                <TileLayer attribution="&copy; OpenStreetMap" url={OSM_TILE_URL} />
                <CoordinatePickerController coords={coords} onSelect={setCoords} />
                {coords && (
                  <Marker
                    position={[coords.lat, coords.lng]}
                    icon={createDraftPinIcon(reportType)}
                  />
                )}
              </MapContainer>
            </div>

            <p className="font-mono text-[11px] text-ink-600 tabular-nums">
              {coords
                ? `${t.pinnedAt} ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`
                : t.noPinAttached}
            </p>
          </div>

          {/* Direct Mobile Camera / Gallery Photo Upload + Optional URL Fallback */}
          <div ref={photoSectionRef} className="border-t border-pearl-300 pt-2">
            <button
              type="button"
              onClick={handleTogglePhotoSection}
              aria-expanded={showPhotoSection}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-ink-700 hover:text-velvet-900"
            >
              <Camera className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
              <span>{t.addPhotoToggle}</span>
              {showPhotoSection ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {showPhotoSection && (
              <div className="mt-2 space-y-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFilePicked}
                  className="hidden"
                />

                {photoUrl && !showUrlFallback ? (
                  <div className="overflow-hidden rounded border border-pearl-400 bg-white">
                    <img
                      src={photoUrl}
                      alt={title || t.addPhotoToggle}
                      className="h-32 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 border-t border-pearl-300 px-3 py-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-pine-700">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {photoSizeKb ? `${photoSizeKb} KB · ` : ''}
                          {t.photoPrivacyNote}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={handleClearPhoto}
                        className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded px-2 font-semibold text-garnet-700 hover:bg-garnet-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.removePhotoBtn}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={processingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded border border-dashed border-pearl-400 bg-white px-4 text-xs font-semibold text-velvet-900 transition-colors hover:border-velvet-900 hover:bg-pearl-200/50 disabled:opacity-60"
                    >
                      {processingPhoto ? (
                        <Loader2 className="h-4 w-4 animate-spin text-brass-700" aria-hidden="true" />
                      ) : (
                        <ImagePlus className="h-4 w-4 text-brass-700" aria-hidden="true" />
                      )}
                      <span>{processingPhoto ? t.compressingPhoto : t.choosePhotoBtn}</span>
                    </button>
                    <p className="flex items-center gap-1.5 text-[11px] text-ink-600">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-pine-700" aria-hidden="true" />
                      <span>{t.photoPrivacyNote}</span>
                    </p>
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    onClick={() => setShowUrlFallback((prev) => !prev)}
                    className="min-h-[40px] text-xs font-medium text-ink-600 underline decoration-pearl-400 underline-offset-4 hover:text-velvet-900"
                  >
                    {t.orPastePhotoUrl}
                  </button>

                  {showUrlFallback && (
                    <div className="mt-1.5">
                      <label htmlFor="report-photo-url" className="sr-only">
                        {t.photoUrlField}
                      </label>
                      <input
                        ref={photoInputRef}
                        id="report-photo-url"
                        type="url"
                        value={photoUrl.startsWith('data:') ? '' : photoUrl}
                        aria-invalid={Boolean(photoError)}
                        aria-describedby={photoError ? 'report-photo-error' : undefined}
                        onChange={(e) => {
                          setPhotoUrl(e.target.value);
                          setPhotoSizeKb(null);
                          if (photoError) setPhotoError(null);
                        }}
                        placeholder="https://…"
                        className={`min-h-[42px] w-full rounded border bg-white px-3 text-sm text-velvet-900 placeholder:text-ink-500 focus:outline-none ${
                          photoError
                            ? 'border-garnet-700 focus:border-garnet-700'
                            : 'border-pearl-400 focus:border-velvet-900'
                        }`}
                      />
                    </div>
                  )}
                </div>

                {photoError && (
                  <p
                    id="report-photo-error"
                    role="alert"
                    className="text-xs font-semibold text-garnet-700"
                  >
                    {photoError}
                  </p>
                )}
              </div>
            )}
          </div>
        </form>

        {/* Sticky Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-pearl-300 bg-pearl-50 px-5 py-3">
          <button
            type="button"
            onClick={requestClose}
            disabled={submitting || processingPhoto}
            className="min-h-[44px] rounded border border-pearl-400 bg-white px-4 text-sm font-semibold text-velvet-900 hover:bg-pearl-200 disabled:opacity-60"
          >
            {t.cancelAction}
          </button>
          <button
            type="submit"
            form="city-report-form"
            disabled={submitting || processingPhoto}
            className="inline-flex min-h-[44px] items-center gap-2 rounded border border-velvet-900 bg-velvet-900 px-5 text-sm font-semibold text-pearl-100 transition-colors hover:bg-velvet-800 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {submitting ? t.submitting : t.submitReport}
          </button>
        </div>
      </div>
    </div>
  );
}
