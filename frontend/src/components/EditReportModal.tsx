import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { Report, UpdateReportPayload } from '../types';
import { CATEGORIES_BY_TYPE, getCategoryLabel } from '../utils/categories';

interface EditReportModalProps {
  report: Report | null;
  lang: Language;
  onClose: () => void;
  onSubmit: (id: number, payload: UpdateReportPayload) => Promise<void>;
}

export function EditReportModal({
  report,
  lang,
  onClose,
  onSubmit,
}: EditReportModalProps) {
  const t = TRANSLATIONS[lang];
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!report) return;
    setCategory(report.category);
    setTitle(report.title);
    setDescription(report.description ?? '');
    setError(null);
    const frame = window.requestAnimationFrame(() => titleInputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [report]);

  useEffect(() => {
    if (!report) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [report, submitting, onClose]);

  if (!report) return null;

  const categories = CATEGORIES_BY_TYPE[report.reportType];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setError(t.titleError);
      titleInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(report.id, {
        category,
        title: trimmedTitle,
        description: description.trim() || null,
        photoUrl: report.photoUrl,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.submitFailedFallback);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-report-title"
      className="fixed inset-0 z-[1020] flex items-end justify-center bg-velvet-950/60 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-lg border border-brass-600/60 bg-pearl-100 shadow-2xl sm:rounded-md"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-brass-600/70 bg-velvet-900 px-5 py-4 text-pearl-100">
          <h2 id="edit-report-title" className="font-serif text-xl font-medium text-white">
            {t.editReportModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label={t.close}
            className="inline-flex h-11 w-11 items-center justify-center rounded text-velvet-mist hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <div
              role="alert"
              className="rounded border border-garnet-200 bg-garnet-50 px-3.5 py-2.5 text-xs font-semibold text-garnet-800"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="edit-report-category"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.categoryField}
            </label>
            <select
              id="edit-report-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-[44px] w-full rounded border border-pearl-400 bg-white px-3 py-2.5 text-sm font-medium leading-snug text-velvet-900 focus:border-velvet-900 focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {getCategoryLabel(cat, lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="edit-report-title-input"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.titleField} <span className="text-garnet-700">*</span>
            </label>
            <input
              ref={titleInputRef}
              id="edit-report-title-input"
              type="text"
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[44px] w-full rounded border border-pearl-400 bg-white px-3 text-sm text-velvet-900 focus:border-velvet-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-report-desc"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.detailsField}
            </label>
            <textarea
              id="edit-report-desc"
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded border border-pearl-400 bg-white px-3 py-2 text-sm text-velvet-900 focus:border-velvet-900 focus:outline-none"
            />
          </div>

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
              className="inline-flex min-h-[44px] items-center gap-2 rounded bg-velvet-900 px-5 text-sm font-semibold text-pearl-100 hover:bg-velvet-800 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? t.savingChanges : t.saveChangesBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
