import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiError,
  confirmReport as confirmReportApi,
  createReport,
  deleteReport as deleteReportApi,
  fetchReports,
  updateReport as updateReportApi,
  updateReportStatus,
} from '../api/client';
import { getPreviewReports, getPreviewRoutes } from '../data/previewSeed';
import type {
  CreateReportPayload,
  Report,
  ReportStatus,
  ReportType,
  UpdateReportPayload,
  User,
} from '../types';

const CONFIRMED_STORAGE_PREFIX = 'ohrid-pulse:confirmed-reports:';
const OUTBOX_STORAGE_KEY = 'ohrid-pulse:offline-outbox';

interface QueuedReportEntry {
  id: string;
  payload: CreateReportPayload;
  queuedAt: string;
}

function readOutbox(): QueuedReportEntry[] {
  try {
    const raw = window.localStorage.getItem(OUTBOX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedReportEntry[]) : [];
  } catch {
    return [];
  }
}

function writeOutbox(items: QueuedReportEntry[]): void {
  try {
    window.localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage failures
  }
}

function readConfirmedIds(userId: number | null): number[] {
  if (!userId) return [];
  try {
    const raw = window.localStorage.getItem(`${CONFIRMED_STORAGE_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is number => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

function saveConfirmedIds(userId: number | null, ids: number[]): void {
  if (!userId) return;
  try {
    window.localStorage.setItem(`${CONFIRMED_STORAGE_PREFIX}${userId}`, JSON.stringify(ids));
  } catch {
    // Ignore storage failures
  }
}

export function useReports(
  filters?: { type?: ReportType; status?: ReportStatus },
  userId: number | null = null,
) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [confirmedIds, setConfirmedIds] = useState<number[]>(() => readConfirmedIds(userId));
  const [queuedCount, setQueuedCount] = useState<number>(() => readOutbox().length);
  const previewInitializedRef = useRef(false);

  useEffect(() => {
    setConfirmedIds(readConfirmedIds(userId));
  }, [userId]);

  const typeFilter = filters?.type;
  const statusFilter = filters?.status;

  const load = useCallback(
    async (options?: { signal?: AbortSignal; background?: boolean }) => {
      if (!options?.background && reports.length === 0) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      try {
        const data = await fetchReports(
          { type: typeFilter, status: statusFilter },
          options?.signal,
        );
        setReports(data);
        setIsPreviewMode(false);
        previewInitializedRef.current = false;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        if (!(err instanceof ApiError)) {
          setIsPreviewMode(true);
          if (!previewInitializedRef.current) {
            const seeded = getPreviewReports().filter(
              (r) =>
                (!typeFilter || r.reportType === typeFilter) &&
                (!statusFilter || r.status === statusFilter),
            );
            setReports(seeded);
            previewInitializedRef.current = true;
          }
        } else {
          setError(err.message);
        }
      } finally {
        if (!options?.signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [typeFilter, statusFilter, reports.length],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load({ signal: controller.signal, background: false });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeFilter, statusFilter]);

  const flushOutbox = useCallback(async (): Promise<number> => {
    const pending = readOutbox();
    if (pending.length === 0 || !navigator.onLine || isPreviewMode) {
      return 0;
    }

    const remaining: QueuedReportEntry[] = [];
    let synced = 0;

    for (const item of pending) {
      try {
        const created = await createReport(item.payload);
        setReports((prev) => [created, ...prev]);
        synced += 1;
      } catch (err) {
        if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
          // Drop permanently invalid/unauthorized queued item instead of looping forever
          continue;
        }
        remaining.push(item);
      }
    }

    writeOutbox(remaining);
    setQueuedCount(remaining.length);
    return synced;
  }, [isPreviewMode]);

  const addReport = useCallback(
    async (
      payload: CreateReportPayload,
      author?: User | null,
    ): Promise<{ report: Report | null; queuedOffline: boolean }> => {
      // Genuine zero-signal lakeside offline queue (St. Naum / Pestani)
      if (!navigator.onLine) {
        const current = readOutbox();
        const entry: QueuedReportEntry = {
          id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          payload,
          queuedAt: new Date().toISOString(),
        };
        const next = [...current, entry];
        writeOutbox(next);
        setQueuedCount(next.length);
        return { report: null, queuedOffline: true };
      }

      if (isPreviewMode) {
        const matchedRoute = payload.routeId
          ? getPreviewRoutes('All').find((r) => r.id === payload.routeId) ?? null
          : null;
        const localReport: Report = {
          id: Date.now(),
          reportType: payload.reportType,
          category: payload.category,
          title: payload.title,
          description: payload.description ?? null,
          lat: payload.lat ?? null,
          lng: payload.lng ?? null,
          routeId: payload.routeId ?? null,
          route: matchedRoute
            ? {
                id: matchedRoute.id,
                origin: matchedRoute.origin,
                destination: matchedRoute.destination,
                operator: matchedRoute.operator,
                season: matchedRoute.season,
              }
            : null,
          photoUrl: payload.photoUrl ?? null,
          status: 'Open',
          confirmations: 1,
          commentCount: 0,
          authorId: author?.id ?? null,
          authorName: author?.displayName ?? null,
          createdAt: new Date().toISOString(),
        };
        setReports((prev) => [localReport, ...prev]);
        return { report: localReport, queuedOffline: false };
      }

      const created = await createReport(payload);
      setReports((prev) => [created, ...prev]);
      return { report: created, queuedOffline: false };
    },
    [isPreviewMode],
  );

  const editReport = useCallback(
    async (id: number, payload: UpdateReportPayload): Promise<Report> => {
      if (isPreviewMode) {
        let updatedReport: Report | undefined;
        setReports((prev) =>
          prev.map((item) => {
            if (item.id !== id) return item;
            updatedReport = {
              ...item,
              category: payload.category,
              title: payload.title,
              description: payload.description ?? null,
              photoUrl: payload.photoUrl ?? null,
            };
            return updatedReport;
          }),
        );
        if (!updatedReport) throw new Error('Report not found.');
        return updatedReport;
      }

      const updated = await updateReportApi(id, payload);
      setReports((prev) => prev.map((item) => (item.id === id ? updated : item)));
      return updated;
    },
    [isPreviewMode],
  );

  const removeReport = useCallback(
    async (id: number): Promise<void> => {
      if (!isPreviewMode) {
        await deleteReportApi(id);
      }
      setReports((prev) => prev.filter((item) => item.id !== id));
    },
    [isPreviewMode],
  );

  const changeStatus = useCallback(
    async (id: number, status: ReportStatus): Promise<Report> => {
      if (isPreviewMode) {
        let updatedReport: Report | undefined;
        setReports((prev) =>
          prev.map((item) => {
            if (item.id !== id) return item;
            updatedReport = { ...item, status };
            return updatedReport;
          }),
        );
        if (!updatedReport) {
          throw new Error('Report not found.');
        }
        return updatedReport;
      }

      const updated = await updateReportStatus(id, status);
      setReports((prev) => prev.map((item) => (item.id === id ? updated : item)));
      return updated;
    },
    [isPreviewMode],
  );

  const confirmReport = useCallback(
    async (id: number): Promise<Report | null> => {
      if (confirmedIds.includes(id)) {
        return null;
      }

      const markConfirmed = () => {
        setConfirmedIds((prev) => {
          if (prev.includes(id)) return prev;
          const next = [...prev, id];
          saveConfirmedIds(userId, next);
          return next;
        });
      };

      if (isPreviewMode) {
        let updatedReport: Report | null = null;
        setReports((prev) =>
          prev.map((item) => {
            if (item.id !== id) return item;
            updatedReport = { ...item, confirmations: (item.confirmations || 1) + 1 };
            return updatedReport;
          }),
        );
        markConfirmed();
        return updatedReport;
      }

      const updated = await confirmReportApi(id);
      setReports((prev) => prev.map((item) => (item.id === id ? updated : item)));
      markConfirmed();
      return updated;
    },
    [confirmedIds, isPreviewMode, userId],
  );

  const adjustCommentCount = useCallback((reportId: number, delta: number) => {
    setReports((prev) =>
      prev.map((item) =>
        item.id === reportId
          ? { ...item, commentCount: Math.max(0, (item.commentCount ?? 0) + delta) }
          : item,
      ),
    );
  }, []);

  return {
    reports,
    loading,
    refreshing,
    error,
    isPreviewMode,
    confirmedIds,
    queuedCount,
    refresh: () => load({ background: true }),
    flushOutbox,
    addReport,
    editReport,
    removeReport,
    changeStatus,
    confirmReport,
    adjustCommentCount,
  };
}
