import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bus,
  Check,
  ExternalLink,
  Loader2,
  Lock,
  MessageSquare,
  Pencil,
  PhoneCall,
  RefreshCw,
  Send,
  Share2,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { ApiError, createComment, deleteComment, fetchComments } from '../api/client';
import { getPreviewComments } from '../data/previewSeed';
import { localizePlaceName } from '../i18n/ohridData';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { Report, ReportComment, ReportStatus, User } from '../types';
import { getStatusOptions } from '../utils/categories';
import { localizeError } from '../utils/errors';
import { formatRelativeTime } from '../utils/time';
import { CategoryBadge } from './CategoryBadge';
import { StatusBadge } from './StatusBadge';

interface ReportDetailSheetProps {
  report: Report;
  lang: Language;
  isPreviewMode: boolean;
  user: User | null;
  isSuperAdmin: boolean;
  isConfirmed: boolean;
  isSavingStatus: boolean;
  onClose: () => void;
  onConfirm: (id: number) => void;
  onShare: (report: Report) => void;
  onStatusChange: (id: number, status: ReportStatus, prevStatus: ReportStatus) => void;
  onEditReport: (report: Report) => void;
  onDeleteReport: (id: number) => Promise<void>;
  onRequireAuthForComment: () => void;
  onCommentCountDelta: (reportId: number, delta: number) => void;
  onNotify: (message: string) => void;
}

// Persists preview-mode comments during a local session
const localPreviewCommentsStore = new Map<number, ReportComment[]>();

export function ReportDetailSheet({
  report,
  lang,
  isPreviewMode,
  user,
  isSuperAdmin,
  isConfirmed,
  isSavingStatus,
  onClose,
  onConfirm,
  onShare,
  onStatusChange,
  onEditReport,
  onDeleteReport,
  onRequireAuthForComment,
  onCommentCountDelta,
  onNotify,
}: ReportDetailSheetProps) {
  const t = TRANSLATIONS[lang];
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const prevUserRef = useRef<User | null>(user);

  const [pendingResolve, setPendingResolve] = useState(false);
  const [confirmingDeleteReport, setConfirmingDeleteReport] = useState(false);
  const [deletingReport, setDeletingReport] = useState(false);

  const [comments, setComments] = useState<ReportComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [commentInputError, setCommentInputError] = useState<string | null>(null);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<number | null>(null);
  const [deletingCommentId, setDeletingCommentId] = useState<number | null>(null);

  const canManageReport =
    isSuperAdmin || (Boolean(user) && report.authorId != null && report.authorId === user?.id);

  const statusOptions = getStatusOptions(lang);

  // Reset transient confirmations when switching selected report
  useEffect(() => {
    setPendingResolve(false);
    setConfirmingDeleteReport(false);
    setConfirmDeleteCommentId(null);
    setCommentInputError(null);
  }, [report.id, report.status]);

  // Focus comment composer automatically when user signs in from the guest CTA
  useEffect(() => {
    if (!prevUserRef.current && user) {
      window.requestAnimationFrame(() => composerRef.current?.focus());
    }
    prevUserRef.current = user;
  }, [user]);

  const loadComments = useCallback(
    (signal?: AbortSignal) => {
      setCommentsError(null);
      if (isPreviewMode) {
        const existing = localPreviewCommentsStore.get(report.id);
        if (existing) {
          setComments(existing);
        } else {
          const seeded = getPreviewComments(report.id, lang);
          localPreviewCommentsStore.set(report.id, seeded);
          setComments(seeded);
        }
        setCommentsLoading(false);
        return;
      }

      setCommentsLoading(true);
      fetchComments(report.id, signal)
        .then((list) => {
          setComments(list);
        })
        .catch((err) => {
          if ((err as Error).name === 'AbortError') return;
          setCommentsError(t.commentsLoadError);
        })
        .finally(() => {
          if (!signal?.aborted) setCommentsLoading(false);
        });
    },
    [report.id, isPreviewMode, lang, t.commentsLoadError],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadComments(controller.signal);
    return () => controller.abort();
  }, [loadComments]);

  const handleStatusSelect = (nextStatus: ReportStatus) => {
    if (nextStatus === report.status) return;
    if (nextStatus === 'Resolved' && report.status !== 'Resolved') {
      setPendingResolve(true);
      return;
    }
    onStatusChange(report.id, nextStatus, report.status);
  };

  const handleSubmitComment = async (e: FormEvent) => {
    e.preventDefault();
    setCommentInputError(null);

    if (!user) {
      onRequireAuthForComment();
      return;
    }

    const trimmed = commentBody.trim();
    if (trimmed.length < 2) {
      setCommentInputError(t.commentMinError);
      composerRef.current?.focus();
      return;
    }

    setPostingComment(true);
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

      setCommentBody('');
      onCommentCountDelta(report.id, 1);
      onNotify(t.toastCommentPosted);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onRequireAuthForComment();
        return;
      }
      setCommentInputError(localizeError(err, lang));
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!user) return;
    setDeletingCommentId(commentId);
    try {
      if (isPreviewMode) {
        const next = comments.filter((c) => c.id !== commentId);
        localPreviewCommentsStore.set(report.id, next);
        setComments(next);
      } else {
        await deleteComment(report.id, commentId);
        setComments((prev) => prev.filter((c) => c.id !== commentId));
      }
      setConfirmDeleteCommentId(null);
      onCommentCountDelta(report.id, -1);
      onNotify(t.toastCommentDeleted);
    } catch (err) {
      onNotify(localizeError(err, lang));
    } finally {
      setDeletingCommentId(null);
    }
  };

  return (
    <aside
      aria-label={t.detailSheetTitle}
      className="sheet-enter absolute inset-x-0 bottom-0 z-[720] flex max-h-[88%] flex-col overflow-hidden rounded-t-lg border-t border-brass-600/60 bg-pearl-100 shadow-2xl md:static md:max-h-none md:w-96 md:rounded-none md:border-l md:border-t-0 md:border-pearl-300 md:shadow-none"
    >
      {/* Editorial Pearl Veil Header */}
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-pearl-300 bg-pearl-50 px-4 py-3.5 sm:px-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <CategoryBadge
              reportType={report.reportType}
              category={report.category}
              lang={lang}
            />
            <StatusBadge status={report.status} lang={lang} />
            <span className="font-mono text-[11px] text-ink-500">
              {formatRelativeTime(report.createdAt, lang)}
            </span>
          </div>

          <h2 className="mt-1.5 font-serif text-[20px] font-medium leading-snug text-velvet-900">
            {report.title}
          </h2>

          {report.authorName && (
            <p className="mt-0.5 text-xs font-medium text-ink-500">
              {t.reportedBy(report.authorName)}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-ink-600 hover:bg-pearl-200 hover:text-velvet-900"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Report Body + Inline Comments */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
        {report.route && (
          <p className="inline-flex items-center gap-1.5 rounded bg-cobalt-50 px-2.5 py-1 text-xs font-semibold text-cobalt-800">
            <Bus className="h-3.5 w-3.5" aria-hidden="true" />
            {localizePlaceName(report.route.origin, lang)} →{' '}
            {localizePlaceName(report.route.destination, lang)}
          </p>
        )}

        {report.description && (
          <p className="text-sm leading-relaxed text-ink-700">{report.description}</p>
        )}

        {report.photoUrl && (
          <a
            href={report.photoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block overflow-hidden rounded border border-pearl-300 bg-white"
          >
            <img
              src={report.photoUrl}
              alt={report.title}
              loading="lazy"
              className="max-h-48 w-full object-cover"
              onError={(e) => {
                (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
              }}
            />
            <span className="flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-velvet-900">
              {t.viewAttachedPhoto}
              <ExternalLink className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
            </span>
          </a>
        )}

        {/* Primary Action Row (Clean Single-Line, >=44px Touch Targets) */}
        <div className="flex flex-wrap items-center gap-2 border-t border-pearl-300 pt-3.5">
          {report.status !== 'Resolved' && (
            <button
              type="button"
              disabled={isConfirmed}
              onClick={() => onConfirm(report.id)}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded border px-3 text-xs font-semibold transition-colors ${
                isConfirmed
                  ? 'border-pine-200 bg-pine-50 text-pine-700'
                  : 'border-pearl-400 bg-white text-velvet-900 hover:border-velvet-900'
              }`}
            >
              {isConfirmed ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ThumbsUp className="h-3.5 w-3.5 shrink-0 text-brass-700" aria-hidden="true" />
              )}
              <span>{isConfirmed ? t.confirmedActive : t.confirmStillActive}</span>
              <span className="font-mono text-[11px] tabular-nums">({report.confirmations})</span>
            </button>
          )}

          {(report.category === 'Water' || report.category === 'Power') &&
            report.status !== 'Resolved' && (
              <a
                href={report.category === 'Water' ? 'tel:+38946250122' : 'tel:+38923205000'}
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded border border-garnet-200 bg-garnet-50 px-3 text-xs font-semibold text-garnet-800 hover:bg-garnet-200/40"
              >
                <PhoneCall className="h-3.5 w-3.5 shrink-0 text-garnet-700" aria-hidden="true" />
                <span>{report.category === 'Water' ? t.callVodovod : t.callEvn}</span>
              </a>
            )}

          <button
            type="button"
            onClick={() => onShare(report)}
            aria-label={`${t.shareLabel}: ${report.title}`}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded border border-pearl-400 bg-white px-3 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/70"
          >
            <Share2 className="h-3.5 w-3.5 shrink-0 text-brass-700" aria-hidden="true" />
            <span>{t.shareLabel}</span>
          </button>
        </div>

        {/* Owner / SuperAdmin Management Controls */}
        {canManageReport && (
          <div className="border-t border-pearl-300 pt-3">
            {confirmingDeleteReport ? (
              <div className="rounded border border-garnet-200 bg-garnet-50 p-3 text-xs text-velvet-900">
                <p className="font-semibold text-garnet-800">{t.confirmDeleteReportPrompt}</p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deletingReport}
                    onClick={async () => {
                      setDeletingReport(true);
                      try {
                        await onDeleteReport(report.id);
                      } catch (err) {
                        onNotify(localizeError(err, lang));
                      } finally {
                        setDeletingReport(false);
                        setConfirmingDeleteReport(false);
                      }
                    }}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded bg-garnet-700 px-3 font-semibold text-white hover:bg-garnet-800 disabled:opacity-60"
                  >
                    {deletingReport && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                    {t.confirmDeleteAction}
                  </button>
                  <button
                    type="button"
                    disabled={deletingReport}
                    onClick={() => setConfirmingDeleteReport(false)}
                    className="min-h-[42px] rounded border border-pearl-400 bg-white px-3 font-semibold text-ink-700 hover:bg-pearl-200"
                  >
                    {t.cancelAction}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onEditReport(report)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded border border-pearl-400 bg-white px-3 text-xs font-semibold text-velvet-900 hover:bg-pearl-200/70"
                >
                  <Pencil className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
                  {t.editReportBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDeleteReport(true)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded border border-garnet-200 bg-garnet-50 px-3 text-xs font-semibold text-garnet-800 hover:bg-garnet-200/40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.deleteReportBtn}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Status Section (SuperAdmin Selector or Quiet Citizen Note) */}
        <div className="border-t border-pearl-300 pt-3">
          {isSuperAdmin ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`detail-status-${report.id}`}
                  className="text-[11px] font-bold uppercase tracking-[0.08em] text-brass-700"
                >
                  {t.statusLabel}
                </label>
                <StatusBadge status={report.status} lang={lang} />
              </div>

              <div className="relative">
                <select
                  id={`detail-status-${report.id}`}
                  value={pendingResolve ? 'Resolved' : report.status}
                  disabled={isSavingStatus}
                  onChange={(e) => handleStatusSelect(e.target.value as ReportStatus)}
                  className="min-h-[44px] w-full rounded border border-pearl-400 bg-white px-3 py-2 text-xs font-semibold leading-snug text-velvet-900 transition-colors hover:border-velvet-900 focus:border-velvet-900 focus:outline-none disabled:bg-pearl-200 disabled:text-ink-500"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {isSavingStatus && (
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 bg-white pl-1 text-velvet-900">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  </span>
                )}
              </div>

              {pendingResolve && (
                <div className="rounded border border-pine-200 bg-pine-50 p-2.5 text-xs text-velvet-900">
                  <p className="font-semibold">{t.confirmResolvePrompt}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingResolve(false);
                        onStatusChange(report.id, 'Resolved', report.status);
                      }}
                      className="min-h-[42px] rounded bg-pine-700 px-3 text-xs font-semibold text-white hover:opacity-90"
                    >
                      {t.confirmResolveAction}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingResolve(false)}
                      className="min-h-[42px] rounded border border-pearl-400 bg-white px-3 text-xs font-semibold text-ink-700 hover:bg-pearl-200"
                    >
                      {t.cancelAction}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-[11px] font-medium text-ink-500">{t.managedByAdminNote}</p>
          )}
        </div>

        {/* Inline Community Updates / Comments Thread */}
        <section aria-label={t.commentsModalTitle} className="border-t border-pearl-300 pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.09em] text-brass-700">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.commentsModalTitle}</span>
              <span className="font-mono text-ink-600">({comments.length})</span>
            </h3>
          </div>

          {commentsLoading ? (
            <div className="flex items-center justify-center py-6 text-xs text-ink-600">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-brass-700" aria-hidden="true" />
              {t.loadingReports}
            </div>
          ) : commentsError ? (
            <div className="mt-3 flex items-center justify-between gap-2 rounded border border-garnet-200 bg-garnet-50 px-3 py-2.5 text-xs text-garnet-800">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {commentsError}
              </span>
              <button
                type="button"
                onClick={() => loadComments()}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded border border-garnet-200 bg-white px-2.5 font-semibold text-garnet-800 hover:bg-garnet-50"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                {t.retry}
              </button>
            </div>
          ) : comments.length === 0 ? (
            <p className="py-4 text-xs text-ink-600">{t.noCommentsYet}</p>
          ) : (
            <div className="mt-2 divide-y divide-pearl-300">
              {comments.map((comment) => {
                const canDeleteComment =
                  Boolean(user) &&
                  (isSuperAdmin || (comment.authorId !== null && comment.authorId === user?.id));
                const isConfirming = confirmDeleteCommentId === comment.id;

                return (
                  <div key={comment.id} className="py-3">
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

                      {canDeleteComment && !isConfirming && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCommentId(comment.id)}
                          aria-label={t.deleteCommentAria}
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded text-ink-500 hover:bg-garnet-50 hover:text-garnet-700"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-ink-700">
                      {comment.body}
                    </p>

                    {isConfirming && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded border border-garnet-200 bg-garnet-50 px-2.5 py-2 text-xs">
                        <span className="font-semibold text-garnet-800">
                          {t.confirmDeleteCommentPrompt}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingCommentId === comment.id}
                            onClick={() => void handleDeleteComment(comment.id)}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded bg-garnet-700 px-2.5 font-semibold text-white hover:bg-garnet-800 disabled:opacity-60"
                          >
                            {deletingCommentId === comment.id && (
                              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                            )}
                            {t.deleteReportBtn}
                          </button>
                          <button
                            type="button"
                            disabled={deletingCommentId === comment.id}
                            onClick={() => setConfirmDeleteCommentId(null)}
                            className="min-h-[38px] rounded border border-pearl-400 bg-white px-2.5 font-semibold text-ink-700 hover:bg-pearl-200"
                          >
                            {t.cancelAction}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Sticky Comment Composer / Guest Gate Footer */}
      <div className="shrink-0 border-t border-pearl-300 bg-pearl-50 px-4 py-3 sm:px-5">
        {user ? (
          <form onSubmit={handleSubmitComment} className="space-y-2">
            {commentInputError && (
              <p role="alert" className="text-xs font-semibold text-garnet-700">
                {commentInputError}
              </p>
            )}
            <textarea
              ref={composerRef}
              rows={2}
              maxLength={600}
              value={commentBody}
              onChange={(e) => {
                setCommentBody(e.target.value);
                if (commentInputError) setCommentInputError(null);
              }}
              placeholder={t.commentPlaceholder}
              className="w-full rounded border border-pearl-400 bg-white px-3 py-2 text-sm text-velvet-900 placeholder:text-ink-500 focus:border-velvet-900 focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-ink-500 tabular-nums">
                {commentBody.length}/600
              </span>
              <button
                type="submit"
                disabled={postingComment}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-velvet-900 px-4 text-xs font-semibold text-pearl-100 transition-colors hover:bg-velvet-800 disabled:opacity-60"
              >
                {postingComment ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-3.5 w-3.5 text-brass-400" aria-hidden="true" />
                )}
                <span>{postingComment ? t.postingComment : t.postComment}</span>
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={onRequireAuthForComment}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded bg-velvet-900 px-4 text-xs font-semibold text-pearl-100 transition-colors hover:bg-velvet-800"
          >
            <Lock className="h-3.5 w-3.5 text-brass-400" aria-hidden="true" />
            <span>{t.signInToComment}</span>
          </button>
        )}
      </div>
    </aside>
  );
}
