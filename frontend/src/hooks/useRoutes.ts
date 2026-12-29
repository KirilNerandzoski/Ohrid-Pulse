import { useCallback, useEffect, useState } from 'react';
import { ApiError, fetchRoutes } from '../api/client';
import { getPreviewRoutes } from '../data/previewSeed';
import type { BusRoute, Season } from '../types';

export function useRoutes(season: Season) {
  const [routes, setRoutes] = useState<BusRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchRoutes(season, signal);
        setRoutes(data);
        setIsPreviewMode(false);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        // If backend API isn't running locally yet, fall back to Ohrid seed preview data
        if (!(err instanceof ApiError)) {
          setRoutes(getPreviewRoutes(season));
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
    [season],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);

    const intervalId = window.setInterval(() => {
      void load();
    }, 60_000);

    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [load]);

  return { routes, loading, error, isPreviewMode, refresh: () => load() };
}
