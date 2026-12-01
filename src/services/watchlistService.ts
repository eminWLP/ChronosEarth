import type { IntelEvent } from '../types/intel';
import { idbGet, idbSet } from './idbCache';

export interface WatchlistState {
  countryIso3s: string[];
  events: IntelEvent[];
}

const WATCHLIST_KEY = 'watchlist-v1';

export const EMPTY_WATCHLIST: WatchlistState = {
  countryIso3s: [],
  events: [],
};

export async function loadWatchlist(): Promise<WatchlistState> {
  const cached = await idbGet<WatchlistState>(WATCHLIST_KEY);
  if (!cached?.payload) return EMPTY_WATCHLIST;
  const isoList = Array.isArray(cached.payload.countryIso3s)
    ? cached.payload.countryIso3s.filter((iso): iso is string => typeof iso === 'string' && iso.length > 0)
    : [];
  const events = Array.isArray(cached.payload.events)
    ? cached.payload.events.filter((ev): ev is IntelEvent => Boolean(ev && typeof ev.id === 'string'))
    : [];
  return { countryIso3s: isoList, events };
}

export async function saveWatchlist(state: WatchlistState): Promise<void> {
  await idbSet(WATCHLIST_KEY, state);
}

export function toggleWatchlistCountry(state: WatchlistState, iso3: string): WatchlistState {
  const normalized = iso3.toUpperCase().trim();
  if (!normalized) return state;
  const exists = state.countryIso3s.includes(normalized);
  return {
    ...state,
    countryIso3s: exists
      ? state.countryIso3s.filter((c) => c !== normalized)
      : [normalized, ...state.countryIso3s],
  };
}

export function toggleWatchlistEvent(state: WatchlistState, event: IntelEvent): WatchlistState {
  const exists = state.events.some((ev) => ev.id === event.id);
  return {
    ...state,
    events: exists
      ? state.events.filter((ev) => ev.id !== event.id)
      : [event, ...state.events],
  };
}
