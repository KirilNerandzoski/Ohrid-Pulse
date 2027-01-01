import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, X } from 'lucide-react';
import { useDialogA11y } from '../hooks/useDialogA11y';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { ChangePasswordPayload } from '../types';
import { localizeError } from '../utils/errors';

interface ChangePasswordModalProps {
  isOpen: boolean;
  lang: Language;
  onClose: () => void;
  onSubmit: (payload: ChangePasswordPayload) => Promise<void>;
}

export function ChangePasswordModal({
  isOpen,
  lang,
  onClose,
  onSubmit,
}: ChangePasswordModalProps) {
  const t = TRANSLATIONS[lang];
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const currentRef = useRef<HTMLInputElement | null>(null);
  const newRef = useRef<HTMLInputElement | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalidField, setInvalidField] = useState<'current' | 'new' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCurrentPassword('');
    setNewPassword('');
    setShowCurrent(false);
    setShowNew(false);
    setError(null);
    setInvalidField(null);
  }, [isOpen]);

  useDialogA11y(isOpen, dialogRef, onClose, {
    disabled: submitting,
    initialFocusRef: currentRef,
  });

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInvalidField(null);

    if (!currentPassword) {
      setError(t.authLoginPasswordRequired);
      setInvalidField('current');
      currentRef.current?.focus();
      return;
    }

    if (newPassword.length < 8) {
      setError(t.authPasswordError);
      setInvalidField('new');
      newRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ currentPassword, newPassword });
      onClose();
    } catch (err) {
      setError(localizeError(err, lang));
      setInvalidField('current');
      currentRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-pw-title"
      className="fixed inset-0 z-[1050] flex items-end justify-center bg-velvet-950/65 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-lg border border-brass-600/60 bg-pearl-100 shadow-2xl sm:rounded-md"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-brass-600/70 bg-velvet-900 px-5 py-4 text-pearl-100">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded border border-white/15 bg-white/10 text-brass-400">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 id="change-pw-title" className="font-serif text-xl font-medium text-white">
              {t.changePasswordTitle}
            </h2>
          </div>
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

        <form
          id="change-pw-form"
          noValidate
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-5"
        >
          {error && (
            <div
              id="change-pw-error"
              role="alert"
              className="rounded border border-garnet-200 bg-garnet-50 px-3.5 py-2.5 text-xs font-semibold text-garnet-800"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="current-pw"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.currentPasswordField}
            </label>
            <div className="relative">
              <input
                ref={currentRef}
                id="current-pw"
                type={showCurrent ? 'text' : 'password'}
                autoComplete="current-password"
                value={currentPassword}
                aria-invalid={invalidField === 'current'}
                aria-describedby={invalidField === 'current' ? 'change-pw-error' : undefined}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  if (error) {
                    setError(null);
                    setInvalidField(null);
                  }
                }}
                className={`min-h-[44px] w-full rounded border bg-white pl-3 pr-12 text-sm text-velvet-900 focus:outline-none ${
                  invalidField === 'current'
                    ? 'border-garnet-700 focus:border-garnet-700'
                    : 'border-pearl-400 focus:border-velvet-900'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowCurrent((p) => !p)}
                aria-label={showCurrent ? t.authHidePassword : t.authShowPassword}
                className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded text-ink-500 hover:bg-pearl-200 hover:text-velvet-900"
              >
                {showCurrent ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-pw"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.newPasswordField}
            </label>
            <div className="relative">
              <input
                ref={newRef}
                id="new-pw"
                type={showNew ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                aria-invalid={invalidField === 'new'}
                aria-describedby={invalidField === 'new' ? 'change-pw-error' : undefined}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (error) {
                    setError(null);
                    setInvalidField(null);
                  }
                }}
                placeholder={t.authPasswordPlaceholder}
                className={`min-h-[44px] w-full rounded border bg-white pl-3 pr-12 text-sm text-velvet-900 placeholder:text-ink-500 focus:outline-none ${
                  invalidField === 'new'
                    ? 'border-garnet-700 focus:border-garnet-700'
                    : 'border-pearl-400 focus:border-velvet-900'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowNew((p) => !p)}
                aria-label={showNew ? t.authHidePassword : t.authShowPassword}
                className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded text-ink-500 hover:bg-pearl-200 hover:text-velvet-900"
              >
                {showNew ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Sticky Pearl Veil Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-pearl-300 bg-pearl-50 px-5 py-3">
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
            form="change-pw-form"
            disabled={submitting}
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
