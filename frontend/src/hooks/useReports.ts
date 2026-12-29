import { useCallback, useEffect, useState } from 'react';
import { ApiError, createReport, fetchReports, updateReportStatus } from '../api/client';
import { getPreviewReports, getPreviewRoutes } from '../data/previewSeed';
import type { CreateReportPayload, Report, ReportStatus, ReportType } from '../types';

export function useReports(filters?: { type?: ReportType; status?: ReportStatus }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const typeFilter = filters?.type;
  const statusFilter = filters?.status;

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchReports(
          { type: typeFilter, status: statusFilter },
          signal,
        );
        setReports(data);
        setIsPreviewMode(false);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        if (!(err instanceof ApiError)) {
          const seeded = getPreviewReports().filter(
            (r) =>
              (!typeFilter || r.reportType === typeFilter) &&
              (!statusFilter || r.status === statusFilter),
          );
          setReports(seeded);
          setIsPreviewMode(true);
        } else {
          setError(err.message);
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [typeFilter, statusFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const addReport = useCallback(
    async (payload: CreateReportPayload): Promise<Report> => {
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
          createdAt: new Date().toISOString(),
        };
        setReports((prev) => [localReport, ...prev]);
        return localReport;
      }

      const created = await createReport(payload);
      setReports((prev) => [created, ...prev]);
      return created;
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

  return {
    reports,
    loading,
    error,
    isPreviewMode,
    refresh: () => load(),
    addReport,
    changeStatus,
  };
}
