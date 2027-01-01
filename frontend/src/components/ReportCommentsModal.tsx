import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Loader2, Lock, MessageSquare, Send, ShieldCheck, Trash2, X } from 'lucide-react';
import { ApiError, createComment, deleteComment, fetchComments } from '../api/client';
import { getPreviewComments } from '../data/previewSeed';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { Report, ReportComment, User } from '../types';
import { formatRelativeTime } from '../utils/time';
import { CategoryBadge } from './CategoryBadge';
import { StatusBadge } from './StatusBadge';

interface ReportCommentsModalProps {
  report: Report | null;
  lang: Language;
  isPreviewMode: boolean;
  user: User | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onCommentCountDelta: (reportId: number, delta: number) => void;
  onNotify: (message: string) => void;
}

// Persists preview-mode comments across modal open/close during a local session
const localPreviewCommentsStore = new Map<number, ReportComment[]>();

export function ReportCommentsModal({
  report,
  lang,
  isPreviewMode,
  user,
  onClose,
  onRequireAuth,
  onCommentCountDelta,
  onNotify,
}: ReportCommentsModalProps) {
  const t = TRANSLATIONS[lang];
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const [comments, setComments] = useState<ReportComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!report) return;
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    setBody('');
    setError(null);

    if (isPreviewMode) {
      const existing = localPreviewCommentsStore.get(report.id);
      if (existing) {
        setComments(existing);
      } else {
        const seeded = getPreviewComments(report.id, lang);
        localPreviewCommentsStore.set(report.id, seeded);
        setComments(seeded);
      }
      setLoading(false);
      return () => {
        previouslyFocusedRef.current?.focus();
      };
    }

    const controller = new AbortController();
    setLoading(true);
    fetchComments(report.id, controller.signal)
      .then((list) => setComments(list))
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setComments(getPreviewComments(report.id, lang));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
      previouslyFocusedRef.current?.focus();
    };
  }, [report, isPreviewMode, lang]);

  useEffect(() => {
    if (!report) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [report, submitting, onClose]);

  if (!report) return null;

  const isSuperAdmin = user?.role === 'SuperAdmin';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      onRequireAuth();
      return;
    }

    const trimmed = body.trim();
    if (trimmed.length < 2) {
      setError(t.commentMinError);
      inputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      if (isPreviewMode) {
        const created: ReportComment = {
          id: Date.now(),
          reportId: report.id,
          authorId: user.id,
          authorName: user.displayName,
          authorRole: user.role,
          body: trimmed,
          createdAt: new Date().toISOString(),
        };
        const next = [...comments, created];
        localPreviewCommentsStore.set(report.id, next);
        setComments(next);
      } else {
        const created = await createComment(report.id, trimmed);
        setComments((prev) => [...prev, created]);
      }

      setBody('');
      onCommentCountDelta(report.id, 1);
      onNotify(t.toastCommentPosted);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onRequireAuth();
        return;
      }
      setError(err instanceof Error ? err.message : t.submitFailedFallback);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!user) return;
    setDeletingId(commentId);
    try {
      if (isPreviewMode) {
        const next = comments.filter((c) => c.id !== commentId);
        localPreviewCommentsStore.set(report.id, next);
        setComments(next);
      } else {
        await deleteComment(report.id, commentId);
        setComments((prev) => prev.filter((c) => c.id !== commentId));
      }
      onCommentCountDelta(report.id, -1);
      onNotify(t.toastCommentDeleted);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.submitFailedFallback);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="comments-modal-title"
      className="fixed inset-0 z-[1010] flex items-end justify-center bg-velvet-950/60 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-lg border border-brass-600/60 bg-pearl-100 shadow-2xl sm:rounded-md"
      >
        {/* Midnight Velvet Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-brass-600/70 bg-velvet-900 px-5 py-4 text-pearl-100">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.09em] text-brass-300">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.commentsModalTitle}</span>
              <span className="font-mono">({comments.length})</span>
            </div>
            <h2
              id="comments-modal-title"
              className="mt-1 truncate font-serif text-lg font-medium text-white"
            >
              {report.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-velvet-mist hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Report Summary Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-pearl-300 bg-pearl-50 px-5 py-2.5">
          <CategoryBadge
            reportType={report.reportType}
            category={report.category}
            lang={lang}
          />
          <StatusBadge status={report.status} lang={lang} />
        </div>

        {/* Comment List */}
        <div className="flex-1 divide-y divide-pearl-300 overflow-y-auto px-5 py-2">
          {loading ? (
            <div className="flex items-center justify-center py-8 text-xs text-ink-600">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-brass-700" aria-hidden="true" />
              {t.loadingReports}
            </div>
          ) : comments.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-600">{t.noCommentsYet}</p>
          ) : (
            comments.map((comment) => {
              const canDelete =
                Boolean(user) &&
                (isSuperAdmin || (comment.authorId !== null && comment.authorId === user?.id));
              return (
                <div key={comment.id} className="py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-velvet-900">
                        {comment.authorName}
                      </span>
                      {comment.authorRole === 'SuperAdmin' && (
                        <span className="inline-flex items-center gap-1 rounded bg-velvet-900 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.07em] text-brass-300">
                          <ShieldCheck className="h-2.5 w-2.5" aria-hidden="true" />
                          {t.superAdminBadge}
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-ink-500">
                        · {formatRelativeTime(comment.createdAt, lang)}
                      </span>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        disabled={deletingId === comment.id}
                        onClick={() => void handleDeleteComment(comment.id)}
                        aria-label={t.deleteCommentAria}
                        className="inline-flex h-9 w-9 items-center justify-center rounded text-ink-500 hover:bg-garnet-50 hover:text-garnet-700 disabled:opacity-50"
                      >
                        {deletingId === comment.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink-700">
                    {comment.body}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Composer / Guest Gate Footer */}
        <div className="shrink-0 border-t border-pearl-300 bg-pearl-50 px-5 py-3.5">
          {user ? (
            <form onSubmit={handleSubmit} className="space-y-2">
              {error && (
                <p role="alert" className="text-xs font-semibold text-garnet-700">
                  {error}
                </p>
              )}
              <textarea
                ref={inputRef}
                rows={2}
                maxLength={600}
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  if (error) setError(null);
                }}
                placeholder={t.commentPlaceholder}
                className="w-full rounded border border-pearl-400 bg-white px-3 py-2 text-sm text-velvet-900 placeholder:text-ink-500 focus:border-velvet-900 focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-ink-500 tabular-nums">
                  {body.length}/600
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded bg-velvet-900 px-4 text-xs font-semibold text-pearl-100 transition-colors hover:bg-velvet-800 disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-3.5 w-3.5 text-brass-400" aria-hidden="true" />
                  )}
                  <span>{submitting ? t.postingComment : t.postComment}</span>
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={onRequireAuth}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded border border-velvet-900 bg-velvet-900 px-4 text-xs font-semibold text-pearl-100 transition-colors hover:bg-velvet-800"
            >
              <Lock className="h-3.5 w-3.5 text-brass-400" aria-hidden="true" />
              <span>{t.signInToComment}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
