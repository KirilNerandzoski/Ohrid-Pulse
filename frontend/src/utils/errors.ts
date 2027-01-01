import { ApiError } from '../api/client';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';

/**
 * Translates HTTP status codes, auth errors, and browser network failures into
 * clean English or Macedonian messages (never leaking raw "TypeError: Failed to fetch").
 */
export function localizeError(err: unknown, lang: Language): string {
  const t = TRANSLATIONS[lang];

  if (err instanceof ApiError) {
    if (err.status === 401) return t.errUnauthorized;
    if (err.status === 403) return t.errForbidden;
    if (err.status === 429) return t.errRateLimited;
    if (err.status >= 500) return t.errServer;
  }

  if (err instanceof Error) {
    const lower = err.message.toLowerCase();
    if (lower.includes('already exists')) return t.authEmailTakenError;
    if (lower.includes('invalid email or password')) return t.authInvalidCredentialsError;
    if (lower.includes('current password is incorrect')) return t.currentPasswordWrongError;
    if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
      return t.errNetwork;
    }
    if (err.message.trim().length > 0) {
      return err.message;
    }
  }

  return t.submitFailedFallback;
}
