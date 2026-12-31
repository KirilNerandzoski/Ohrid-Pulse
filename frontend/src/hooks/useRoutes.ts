import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, fetchRoutes } from '../api/client';
import { getPreviewRoutes } from '../data/previewSeed';
import type { BusRoute, Season } from '../types';
import { formatSkopjeClock } from '../utils/time';

const CACHE_KEY_PREFIX = 'ohrid-pulse:routes-cache:';

interface CachedRoutesPayload {
  savedAt: string;
  routes: BusRoute[];
}

function readCachedRoutes(season: Season): CachedRoutesPayload | null {
  try {
    const raw = window.localStorage.getItem(`${CACHE_KEY_PREFIX}${season}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedRoutesPayload;
    if (Array.isArray(parsed.routes) && parsed.routes.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore cache read failures
  }
  return null;
}

function writeCachedRoutes(season: Season, routes: BusRoute[]): string {
  const savedAt = formatSkopjeClock().time;
  try {
    const payload: CachedRoutesPayload = { savedAt, routes };
    window.localStorage.setItem(`${CACHE_KEY_PREFIX}${season}`, JSON.stringify(payload));
  } catch {
    // Ignore quota errors
  }
  return savedAt;
}

export function useRoutes(season: Season) {
  const [routes, setRoutes] = useState<BusRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [offlineCacheTime, setOfflineCacheTime] = useState<string | null>(null);
  const hasLoadedSeasonRef = useRef<Season | null>(null);

  const load = useCallback(
    async (options?: { signal?: AbortSignal; background?: boolean }) => {
      const isInitialForSeason = hasLoadedSeasonRef.current !== season;
      if (isInitialForSeason && !options?.background) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      try {
        const data = await fetchRoutes(season, options?.signal);
        setRoutes(data);
        setIsPreviewMode(false);
        setOfflineCacheTime(null);
        writeCachedRoutes(season, data);
        hasLoadedSeasonRef.current = season;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        if (!(err instanceof ApiError)) {
          // Prefer previously cached live schedules (zero-signal lakeside mode) before sample fallback
          const cached = readCachedRoutes(season);
          if (cached) {
            setRoutes(cached.routes);
            setOfflineCacheTime(cached.savedAt);
            setIsPreviewMode(false);
          } else {
            setRoutes(getPreviewRoutes(season));
            setOfflineCacheTime(null);
            setIsPreviewMode(true);
          }
          hasLoadedSeasonRef.current = season;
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
    [season],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load({ signal: controller.signal, background: false });

    // Silent background poll every 60s — never flashes loading skeletons mid-read
    const intervalId = window.setInterval(() => {
      void load({ background: true });
    }, 60_000);

    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [load]);

  return {
    routes,
    loading,
    refreshing,
    error,
    isPreviewMode,
    offlineCacheTime,
    refresh: () => load({ background: true }),
  };
}
