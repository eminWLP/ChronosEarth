import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EMPTY_WATCHLIST,
  loadWatchlist,
  saveWatchlist,
  toggleWatchlistCountry,
  toggleWatchlistEvent,
  type WatchlistState,
} from '../services/watchlistService';
import type { IntelEvent } from '../types/intel';

export function useWatchlist() {
  const [watchlist, setWatchlist] = useState<WatchlistState>(EMPTY_WATCHLIST);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    loadWatchlist()
      .then((loaded) => {
        if (isMountedRef.current) setWatchlist(loaded);
      })
      .catch((err) => {
        console.warn('İzleme listesi yüklenemedi:', err);
      });
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const toggleCountry = useCallback((iso3: string) => {
    setWatchlist((prev) => {
      const next = toggleWatchlistCountry(prev, iso3);
      void saveWatchlist(next);
      return next;
    });
  }, []);

  const toggleEvent = useCallback((event: IntelEvent) => {
    setWatchlist((prev) => {
      const next = toggleWatchlistEvent(prev, event);
      void saveWatchlist(next);
      return next;
    });
  }, []);

  const isCountryWatched = useCallback(
    (iso3?: string | null) => Boolean(iso3 && watchlist.countryIso3s.includes(iso3.toUpperCase())),
    [watchlist.countryIso3s]
  );

  const isEventWatched = useCallback(
    (eventId?: string | null) => Boolean(eventId && watchlist.events.some((ev) => ev.id === eventId)),
    [watchlist.events]
  );

  return {
    watchlist,
    toggleCountry,
    toggleEvent,
    isCountryWatched,
    isEventWatched,
  };
}
