import { type ChangeEvent, type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, ShieldCheck, Trash2, X } from 'lucide-react';
import { processReportPhoto } from '../api/storage';
import { useDialogA11y } from '../hooks/useDialogA11y';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { Report, UpdateReportPayload } from '../types';
import { CATEGORIES_BY_TYPE, getCategoryLabel } from '../utils/categories';
import { localizeError } from '../utils/errors';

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
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isDirty = Boolean(
    report &&
      (category !== report.category ||
        title !== report.title ||
        description !== (report.description ?? '') ||
        (photoUrl ?? null) !== (report.photoUrl ?? null)),
  );

  useEffect(() => {
    if (!report) return;
    setCategory(report.category);
    setTitle(report.title);
    setDescription(report.description ?? '');
    setPhotoUrl(report.photoUrl ?? null);
    setProcessingPhoto(false);
    setConfirmDiscard(false);
    setError(null);
  }, [report]);

  const requestClose = useCallback(() => {
    if (submitting || processingPhoto) return;
    if (isDirty && !confirmDiscard) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  }, [submitting, processingPhoto, isDirty, confirmDiscard, onClose]);

  useDialogA11y(Boolean(report), dialogRef, requestClose, {
    disabled: submitting || processingPhoto,
    initialFocusRef: titleInputRef,
  });

  if (!report) return null;

  const categories = CATEGORIES_BY_TYPE[report.reportType];

  const handlePhotoPicked = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setProcessingPhoto(true);
    try {
      const processed = await processReportPhoto(file);
      setPhotoUrl(processed.photoUrl);
    } catch (err) {
      setError(localizeError(err, lang));
    } finally {
      setProcessingPhoto(false);
      e.target.value = '';
    }
  };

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
        photoUrl: photoUrl || null,
      });
      onClose();
    } catch (err) {
      setError(localizeError(err, lang));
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
        if (e.target === e.currentTarget) requestClose();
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
                onClick={onClose}
                className="min-h-[40px] rounded bg-garnet-700 px-3 font-semibold text-white hover:bg-garnet-800"
              >
                {t.discardDraft}
              </button>
            </div>
          </div>
        )}

        <form
          id="edit-report-form"
          noValidate
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-5"
        >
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

          {/* Photo Preview / Replace / Remove */}
          <div className="space-y-2 border-t border-pearl-300 pt-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoPicked}
              className="hidden"
            />
            {photoUrl ? (
              <div className="overflow-hidden rounded border border-pearl-400 bg-white">
                <img
                  src={photoUrl}
                  alt={title}
                  className="h-32 w-full object-cover"
                />
                <div className="flex items-center justify-between gap-2 border-t border-pearl-300 px-3 py-2 text-xs">
                  <button
                    type="button"
                    disabled={processingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 font-semibold text-velvet-900 hover:underline"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
                    {t.choosePhotoBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoUrl(null)}
                    className="inline-flex min-h-[40px] items-center gap-1 font-semibold text-garnet-700 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.removePhotoBtn}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled={processingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded border border-dashed border-pearl-400 bg-white px-4 text-xs font-semibold text-velvet-900 hover:border-velvet-900 hover:bg-pearl-200/50 disabled:opacity-60"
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
          </div>
        </form>

        {/* Sticky Pearl Veil Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-pearl-300 bg-pearl-50 px-5 py-3">
          <button
            type="button"
            onClick={requestClose}
            disabled={submitting || processingPhoto}
            className="min-h-[44px] rounded border border-pearl-400 bg-white px-4 text-sm font-semibold text-velvet-900 hover:bg-pearl-200"
          >
            {t.cancelAction}
          </button>
          <button
            type="submit"
            form="edit-report-form"
            disabled={submitting || processingPhoto}
            className="inline-flex min-h-[44px] items-center gap-2 rounded bg-velvet-900 px-5 text-sm font-semibold text-pearl-100 hover:bg-velvet-800 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {submitting ? t.savingChanges : t.saveChangesBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
