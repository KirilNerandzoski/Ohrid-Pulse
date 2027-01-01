import { type FormEvent, useEffect, useRef, useState } from 'react';
import { KeyRound, Loader2, X } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { ChangePasswordPayload } from '../types';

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
  const currentRef = useRef<HTMLInputElement | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCurrentPassword('');
    setNewPassword('');
    setError(null);
    const frame = window.requestAnimationFrame(() => currentRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!currentPassword) {
      setError(t.authLoginPasswordRequired);
      currentRef.current?.focus();
      return;
    }

    if (newPassword.length < 8) {
      setError(t.authPasswordError);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ currentPassword, newPassword });
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.authFailedFallback;
      setError(
        msg.toLowerCase().includes('incorrect') ? t.currentPasswordWrongError : msg,
      );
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
      <div className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-lg border border-brass-600/60 bg-pearl-100 shadow-2xl sm:rounded-md">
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
              htmlFor="current-pw"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.currentPasswordField}
            </label>
            <input
              ref={currentRef}
              id="current-pw"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="min-h-[44px] w-full rounded border border-pearl-400 bg-white px-3 text-sm text-velvet-900 focus:border-velvet-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="new-pw"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.newPasswordField}
            </label>
            <input
              id="new-pw"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t.authPasswordPlaceholder}
              className="min-h-[44px] w-full rounded border border-pearl-400 bg-white px-3 text-sm text-velvet-900 placeholder:text-ink-500 focus:border-velvet-900 focus:outline-none"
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
