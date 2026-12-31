import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Loader2, Lock, ShieldCheck, X } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { AuthMode, LoginPayload, RegisterPayload } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthMode;
  reasonMessage?: string | null;
  lang: Language;
  onClose: () => void;
  onLogin: (payload: LoginPayload) => Promise<void>;
  onRegister: (payload: RegisterPayload) => Promise<void>;
}

type InvalidField = 'displayName' | 'email' | 'password' | null;

export function AuthModal({
  isOpen,
  initialMode = 'login',
  reasonMessage,
  lang,
  onClose,
  onLogin,
  onRegister,
}: AuthModalProps) {
  const t = TRANSLATIONS[lang];
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [invalidField, setInvalidField] = useState<InvalidField>(null);

  useEffect(() => {
    if (!isOpen) return;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    setMode(initialMode);
    setDisplayName('');
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setFieldError(null);
    setInvalidField(null);

    const frame = window.requestAnimationFrame(() => {
      if (initialMode === 'register') {
        nameInputRef.current?.focus();
      } else {
        emailInputRef.current?.focus();
      }
    });
    return () => {
      window.cancelAnimationFrame(frame);
      previouslyFocusedRef.current?.focus();
    };
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleModeSwitch = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFieldError(null);
    setInvalidField(null);
    window.requestAnimationFrame(() => {
      if (nextMode === 'register') {
        nameInputRef.current?.focus();
      } else {
        emailInputRef.current?.focus();
      }
    });
  };

  const localizeAuthError = (rawMessage: string): string => {
    const lower = rawMessage.toLowerCase();
    if (lower.includes('already exists')) return t.authEmailTakenError;
    if (lower.includes('invalid email or password')) return t.authInvalidCredentialsError;
    return rawMessage || t.authFailedFallback;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldError(null);
    setInvalidField(null);

    // Validate strictly in top-to-bottom DOM order
    if (mode === 'register') {
      const trimmedName = displayName.trim();
      if (trimmedName.length < 2) {
        setFieldError(t.authNameError);
        setInvalidField('displayName');
        nameInputRef.current?.focus();
        return;
      }
    }

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFieldError(t.authEmailError);
      setInvalidField('email');
      emailInputRef.current?.focus();
      return;
    }

    if (mode === 'register' && password.length < 8) {
      setFieldError(t.authPasswordError);
      setInvalidField('password');
      passwordInputRef.current?.focus();
      return;
    }

    if (mode === 'login' && password.length === 0) {
      setFieldError(t.authLoginPasswordRequired);
      setInvalidField('password');
      passwordInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await onRegister({
          displayName: displayName.trim(),
          email: trimmedEmail,
          password,
        });
      } else {
        await onLogin({
          email: trimmedEmail,
          password,
        });
      }
    } catch (err) {
      const message = err instanceof Error ? localizeAuthError(err.message) : t.authFailedFallback;
      setFieldError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-[1050] flex items-end justify-center bg-velvet-950/65 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-lg border border-brass-600/60 bg-pearl-100 shadow-2xl sm:rounded-md"
      >
        {/* Midnight Velvet Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-brass-600/70 bg-velvet-900 px-5 py-4 text-pearl-100">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded border border-white/15 bg-white/10 text-brass-400">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="auth-modal-title" className="font-serif text-xl font-medium text-white">
                {mode === 'login' ? t.authModalSignInTitle : t.authModalRegisterTitle}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-velvet-mist">
                {t.authModalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label={t.close}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-velvet-mist hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="shrink-0 border-b border-pearl-300 bg-pearl-50 px-5 py-3">
          <div className="grid grid-cols-2 gap-1 rounded border border-pearl-400 bg-pearl-200/70 p-1">
            <button
              type="button"
              onClick={() => handleModeSwitch('login')}
              aria-pressed={mode === 'login'}
              className={`min-h-[42px] rounded text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-velvet-900 text-white shadow-sm'
                  : 'text-ink-700 hover:text-velvet-900'
              }`}
            >
              {t.signIn}
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('register')}
              aria-pressed={mode === 'register'}
              className={`min-h-[42px] rounded text-xs font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-velvet-900 text-white shadow-sm'
                  : 'text-ink-700 hover:text-velvet-900'
              }`}
            >
              {t.createAccount}
            </button>
          </div>
        </div>

        <form noValidate onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5">
          {reasonMessage && (
            <div className="flex items-start gap-2 rounded border border-brass-500/60 bg-brass-50 px-3.5 py-2.5 text-xs font-medium text-velvet-900">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-brass-700"
                aria-hidden="true"
              />
              <span>{reasonMessage}</span>
            </div>
          )}

          {fieldError && (
            <div
              id="auth-form-error"
              role="alert"
              className="rounded border border-garnet-200 bg-garnet-50 px-3.5 py-2.5 text-xs font-semibold text-garnet-800"
            >
              {fieldError}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-display-name"
                className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
              >
                {t.authDisplayNameField} <span className="text-garnet-700">*</span>
              </label>
              <input
                ref={nameInputRef}
                id="auth-display-name"
                type="text"
                autoComplete="name"
                maxLength={80}
                value={displayName}
                aria-invalid={invalidField === 'displayName'}
                aria-describedby={invalidField === 'displayName' ? 'auth-form-error' : undefined}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (fieldError) {
                    setFieldError(null);
                    setInvalidField(null);
                  }
                }}
                placeholder={t.authDisplayNamePlaceholder}
                className={`min-h-[44px] w-full rounded border bg-white px-3 text-sm text-velvet-900 placeholder:text-ink-500 focus:outline-none ${
                  invalidField === 'displayName'
                    ? 'border-garnet-700 focus:border-garnet-700'
                    : 'border-pearl-400 focus:border-velvet-900'
                }`}
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.authEmailField} <span className="text-garnet-700">*</span>
            </label>
            <input
              ref={emailInputRef}
              id="auth-email"
              type="email"
              autoComplete="email"
              maxLength={255}
              value={email}
              aria-invalid={invalidField === 'email'}
              aria-describedby={invalidField === 'email' ? 'auth-form-error' : undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldError) {
                  setFieldError(null);
                  setInvalidField(null);
                }
              }}
              placeholder={t.authEmailPlaceholder}
              className={`min-h-[44px] w-full rounded border bg-white px-3 text-sm text-velvet-900 placeholder:text-ink-500 focus:outline-none ${
                invalidField === 'email'
                  ? 'border-garnet-700 focus:border-garnet-700'
                  : 'border-pearl-400 focus:border-velvet-900'
              }`}
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
            >
              {t.authPasswordField} <span className="text-garnet-700">*</span>
            </label>
            <div className="relative">
              <input
                ref={passwordInputRef}
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                maxLength={128}
                value={password}
                aria-invalid={invalidField === 'password'}
                aria-describedby={invalidField === 'password' ? 'auth-form-error' : undefined}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldError) {
                    setFieldError(null);
                    setInvalidField(null);
                  }
                }}
                placeholder={t.authPasswordPlaceholder}
                className={`min-h-[44px] w-full rounded border bg-white pl-3 pr-12 text-sm text-velvet-900 placeholder:text-ink-500 focus:outline-none ${
                  invalidField === 'password'
                    ? 'border-garnet-700 focus:border-garnet-700'
                    : 'border-pearl-400 focus:border-velvet-900'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t.authHidePassword : t.authShowPassword}
                className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded text-ink-500 hover:bg-pearl-200 hover:text-velvet-900"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded bg-velvet-900 px-5 text-sm font-semibold text-pearl-100 transition-colors hover:bg-velvet-800 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>
              {submitting
                ? mode === 'login'
                  ? t.authSigningIn
                  : t.authCreatingAccount
                : mode === 'login'
                  ? t.signIn
                  : t.createAccount}
            </span>
          </button>

          <div className="border-t border-pearl-300 pt-3 text-center">
            <button
              type="button"
              onClick={() => handleModeSwitch(mode === 'login' ? 'register' : 'login')}
              className="min-h-[44px] text-xs font-semibold text-velvet-900 underline decoration-brass-500 underline-offset-4 hover:text-brass-800"
            >
              {mode === 'login' ? t.authSwitchToRegister : t.authSwitchToLogin}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
