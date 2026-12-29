import { type FormEvent, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Loader2,
  LocateFixed,
  MapPin,
  Trash2,
  X,
} from 'lucide-react';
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

function createDraftPinIcon(type: ReportType): L.DivIcon {
  const color = REPORT_TYPE_META[type].pinColor;
  return L.divIcon({
    className: 'ohrid-marker-pin',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" style="filter:drop-shadow(0 2px 4px rgba(18,35,52,0.36));"><circle cx="14" cy="14" r="10.5" fill="${color}" stroke="#F8F6F1" stroke-width="2.2"/><circle cx="14" cy="14" r="3.8" fill="#FFFFFF"/></svg>`,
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
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const [reportType, setReportType] = useState<ReportType>('Issue');
  const [category, setCategory] = useState<string>(CATEGORIES_BY_TYPE.Issue[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showPhotoInput, setShowPhotoInput] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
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

  const isDirty = Boolean(title.trim() || description.trim() || photoUrl.trim());

  useEffect(() => {
    if (!isOpen) return;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    setReportType('Issue');
    setCategory(CATEGORIES_BY_TYPE.Issue[0]);
    setTitle('');
    setDescription('');
    setShowPhotoInput(false);
    setPhotoUrl('');
    setRouteId('');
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

  const requestClose = () => {
    if (submitting) return;
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  };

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
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
  });

  if (!isOpen) return null;

  const availableCategories = CATEGORIES_BY_TYPE[reportType];

  const handleTypeChange = (nextType: ReportType) => {
    setReportType(nextType);
    setCategory(CATEGORIES_BY_TYPE[nextType][0]);
    if (nextType !== 'BusDelay') {
      setRouteId('');
    }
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
    if (trimmedPhoto && !/^https?:\/\/.+/i.test(trimmedPhoto)) {
      setPhotoError(t.photoUrlError);
      setShowPhotoInput(true);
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
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit report.');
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
            <p className="mt-0.5 text-xs text-[#B8C7D6]">{t.reportModalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            disabled={submitting}
            aria-label={t.close}
            className="inline-flex h-11 w-11 items-center justify-center rounded text-[#B8C7D6] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {confirmDiscard && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-garnet-200 bg-garnet-50 px-5 py-2.5 text-xs text-velvet-900">
            <span className="font-semibold">{t.discardPrompt}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="min-h-[34px] rounded border border-pearl-400 bg-white px-2.5 font-semibold text-velvet-900 hover:bg-pearl-200"
              >
                {t.keepEditing}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[34px] rounded bg-garnet-700 px-2.5 font-semibold text-white hover:bg-garnet-800"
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
                className="min-h-[42px] w-full rounded border border-pearl-400 bg-white px-3 text-sm font-medium text-velvet-900 focus:border-velvet-900 focus:outline-none"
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
                  className="min-h-[42px] w-full rounded border border-pearl-400 bg-white px-3 text-sm font-medium text-velvet-900 focus:border-velvet-900 focus:outline-none"
                >
                  <option value="">{t.routeSelectPlaceholder}</option>
                  {routes.map((route) => (
                    <option key={route.id} value={route.id}>
                      {route.origin} → {route.destination}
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
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-pearl-400 bg-white px-2.5 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/70 disabled:opacity-60"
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
                    className="inline-flex min-h-[36px] items-center gap-1 rounded px-2 text-xs font-semibold text-ink-600 hover:bg-pearl-200 hover:text-garnet-700"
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
                    className={`min-h-[34px] rounded border px-2.5 text-xs font-medium transition-colors ${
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

          {/* Optional Photo URL */}
          <div className="border-t border-pearl-300 pt-2">
            <button
              type="button"
              onClick={() => setShowPhotoInput((prev) => !prev)}
              aria-expanded={showPhotoInput}
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-ink-700 hover:text-velvet-900"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.addPhotoToggle}</span>
              {showPhotoInput ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {showPhotoInput && (
              <div className="mt-2">
                <label htmlFor="report-photo-url" className="sr-only">
                  {t.photoUrlField}
                </label>
                <input
                  ref={photoInputRef}
                  id="report-photo-url"
                  type="url"
                  value={photoUrl}
                  aria-invalid={Boolean(photoError)}
                  aria-describedby={photoError ? 'report-photo-error' : undefined}
                  onChange={(e) => {
                    setPhotoUrl(e.target.value);
                    if (photoError) setPhotoError(null);
                  }}
                  placeholder="https://…"
                  className={`min-h-[42px] w-full rounded border bg-white px-3 text-sm text-velvet-900 placeholder:text-ink-500 focus:outline-none ${
                    photoError
                      ? 'border-garnet-700 focus:border-garnet-700'
                      : 'border-pearl-400 focus:border-velvet-900'
                  }`}
                />
                {photoError && (
                  <p
                    id="report-photo-error"
                    role="alert"
                    className="mt-1 text-xs font-semibold text-garnet-700"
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
            disabled={submitting}
            className="min-h-[44px] rounded border border-pearl-400 bg-white px-4 text-sm font-semibold text-velvet-900 hover:bg-pearl-200 disabled:opacity-60"
          >
            {t.cancelAction}
          </button>
          <button
            type="submit"
            form="city-report-form"
            disabled={submitting}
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
