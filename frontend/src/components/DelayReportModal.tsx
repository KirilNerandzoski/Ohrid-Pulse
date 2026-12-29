import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowRight, Bus, Loader2, X } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { BusRoute, CreateReportPayload } from '../types';
import { OHRID_BUS_STATION } from '../utils/categories';

interface DelayReportModalProps {
  route: BusRoute | null;
  lang: Language;
  onClose: () => void;
  onSubmit: (payload: CreateReportPayload) => Promise<void>;
}

const DELAY_PRESETS_EN = ['+10 min late', '+15 min late', '+30 min late'];
const DELAY_PRESETS_MK = ['доцни +10 мин', 'доцни +15 мин', 'доцни +30 мин'];

export function DelayReportModal({
  route,
  lang,
  onClose,
  onSubmit,
}: DelayReportModalProps) {
  const t = TRANSLATIONS[lang];
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const [category, setCategory] = useState<'LateBus' | 'CancelledBus'>('LateBus');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!route) return;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    setCategory('LateBus');
    setTitle(
      lang === 'mk'
        ? `Автобусот ${route.origin} → ${route.destination} доцни +15 мин`
        : `${route.origin} → ${route.destination} bus running 15 min late`,
    );
    setDescription('');
    setTitleError(null);
    setSubmitError(null);

    const frame = window.requestAnimationFrame(() => {
      titleInputRef.current?.focus();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      previouslyFocusedRef.current?.focus();
    };
  }, [route, lang]);

  useEffect(() => {
    if (!route) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled])',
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
  }, [route, submitting, onClose]);

  if (!route) return null;

  const presets = lang === 'mk' ? DELAY_PRESETS_MK : DELAY_PRESETS_EN;

  const handleCategoryPick = (next: 'LateBus' | 'CancelledBus') => {
    setCategory(next);
    if (next === 'CancelledBus') {
      setTitle(
        lang === 'mk'
          ? `Откажан автобус ${route.origin} → ${route.destination} (${route.nextDeparture ?? ''})`
          : `${route.origin} → ${route.destination} (${route.nextDeparture ?? 'next'}) bus cancelled`,
      );
    } else {
      setTitle(
        lang === 'mk'
          ? `Автобусот ${route.origin} → ${route.destination} доцни +15 мин`
          : `${route.origin} → ${route.destination} bus running 15 min late`,
      );
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTitleError(null);
    setSubmitError(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setTitleError(t.titleError);
      titleInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        reportType: 'BusDelay',
        category,
        title: trimmedTitle,
        description: description.trim() || null,
        routeId: route.id,
        lat: OHRID_BUS_STATION[0],
        lng: OHRID_BUS_STATION[1],
      });
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to post delay.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delay-modal-title"
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-velvet-950/60 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-md overflow-hidden rounded-t-lg border border-brass-600/60 bg-pearl-100 shadow-2xl sm:rounded-md"
      >
        <div className="flex items-center justify-between border-b border-brass-600/70 bg-velvet-900 px-5 py-4 text-pearl-100">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded border border-white/15 bg-white/10 text-brass-400">
              <Bus className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="delay-modal-title" className="font-serif text-lg font-medium text-white">
                {t.delayModalTitle}
              </h2>
              <p className="inline-flex items-center gap-1 text-xs font-semibold text-brass-300">
                <span>{route.origin}</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                <span>{route.destination}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label={t.close}
            className="inline-flex h-11 w-11 items-center justify-center rounded text-[#B8C7D6] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4 p-5">
          {submitError && (
            <div
              role="alert"
              className="rounded border border-garnet-200 bg-garnet-50 px-3.5 py-2.5 text-xs font-semibold text-garnet-800"
            >
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleCategoryPick('LateBus')}
              aria-pressed={category === 'LateBus'}
              className={`min-h-[42px] rounded border px-3 text-xs font-semibold transition-colors ${
                category === 'LateBus'
                  ? 'border-velvet-900 bg-velvet-900 text-white'
                  : 'border-pearl-400 bg-white text-ink-700 hover:bg-pearl-200'
              }`}
            >
              {t.lateBusBtn}
            </button>
            <button
              type="button"
              onClick={() => handleCategoryPick('CancelledBus')}
              aria-pressed={category === 'CancelledBus'}
              className={`min-h-[42px] rounded border px-3 text-xs font-semibold transition-colors ${
                category === 'CancelledBus'
                  ? 'border-garnet-700 bg-garnet-50 text-garnet-800'
                  : 'border-pearl-400 bg-white text-ink-700 hover:bg-pearl-200'
              }`}
            >
              {t.cancelledBusBtn}
            </button>
          </div>

          {category === 'LateBus' && (
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    setTitle(
                      lang === 'mk'
                        ? `Автобусот ${route.origin} → ${route.destination} ${preset}`
                        : `${route.origin} → ${route.destination} bus ${preset}`,
                    )
                  }
                  className="min-h-[36px] rounded border border-pearl-400 bg-white px-3 text-xs font-semibold text-velvet-900 hover:bg-pearl-200"
                >
                  {preset}
                </button>
              ))}
            </div>
          )}

          <div>
            <label
              htmlFor="delay-title"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.headlineField} <span className="text-garnet-700">*</span>
            </label>
            <input
              ref={titleInputRef}
              id="delay-title"
              type="text"
              maxLength={150}
              value={title}
              aria-invalid={Boolean(titleError)}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError(null);
              }}
              className={`min-h-[42px] w-full rounded border bg-white px-3 text-sm text-velvet-900 focus:outline-none ${
                titleError
                  ? 'border-garnet-700 focus:border-garnet-700'
                  : 'border-pearl-400 focus:border-velvet-900'
              }`}
            />
            {titleError && (
              <p role="alert" className="mt-1 text-xs font-semibold text-garnet-700">
                {titleError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="delay-notes"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.riderNotesField}
            </label>
            <textarea
              id="delay-notes"
              rows={2}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.riderNotesPlaceholder}
              className="w-full rounded border border-pearl-400 bg-white px-3 py-2 text-sm text-velvet-900 placeholder:text-ink-500 focus:border-velvet-900 focus:outline-none"
            />
          </div>

          <p className="text-xs text-ink-600">
            {t.linkedRouteNote(route.origin, route.destination)}
          </p>

          <div className="flex items-center justify-end gap-2.5 border-t border-pearl-300 pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[44px] rounded border border-pearl-400 bg-white px-4 text-sm font-semibold text-velvet-900 hover:bg-pearl-200"
            >
              {t.cancelAction}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] items-center gap-2 rounded border border-velvet-900 bg-velvet-900 px-5 text-sm font-semibold text-pearl-100 hover:bg-velvet-800 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? t.posting : t.postDelay}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
