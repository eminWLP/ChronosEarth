/**
 * ChronosEarth — Bölgesel İzleme Listesi & Geofence Motoru (Watchlist System)
 * %100 Yerel çalışır, kullanıcının işaretlediği kritik bölgeleri ve ülkeleri izler.
 * Veriler localStorage üzerinde kalıcı olarak tutulur.
 */

import type { WorldEvent } from '@/types/event'

export interface WatchlistItem {
  id: string
  name: string
  type: 'country' | 'hotspot' | 'geofence'
  countryCode?: string
  lat?: number
  lng?: number
  radiusKm?: number
  addedAt: number
}

const STORAGE_KEY = 'chronosearth_watchlist_v1'

export const DEFAULT_WATCHLIST: WatchlistItem[] = [
  {
    id: 'wl-tr',
    name: 'Türkiye',
    type: 'country',
    countryCode: 'TR',
    addedAt: 1700000000000,
  },
  {
    id: 'wl-ua',
    name: 'Ukrayna',
    type: 'country',
    countryCode: 'UA',
    addedAt: 1700000000000,
  },
  {
    id: 'wl-mideast',
    name: 'Doğu Akdeniz & Levant',
    type: 'geofence',
    lat: 33.5,
    lng: 35.5,
    radiusKm: 600,
    addedAt: 1700000000000,
  },
]

export function loadWatchlist(): WatchlistItem[] {
  if (typeof window === 'undefined') return DEFAULT_WATCHLIST
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_WATCHLIST))
      return DEFAULT_WATCHLIST
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_WATCHLIST
  } catch {
    return DEFAULT_WATCHLIST
  }
}

export function saveWatchlist(items: WatchlistItem[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  } catch {
    // quota exceeded vs. sessizce geç
  }
}

export function addToWatchlist(item: Omit<WatchlistItem, 'addedAt'>): WatchlistItem[] {
  const current = loadWatchlist()
  if (current.some((x) => x.id === item.id || x.name.toLowerCase() === item.name.toLowerCase())) {
    return current
  }
  const updated = [...current, { ...item, addedAt: Date.now() }]
  saveWatchlist(updated)
  return updated
}

export function removeFromWatchlist(id: string): WatchlistItem[] {
  const current = loadWatchlist()
  const updated = current.filter((x) => x.id !== id && x.countryCode !== id)
  saveWatchlist(updated)
  return updated
}

export function isItemWatched(idOrCode: string, items?: WatchlistItem[]): boolean {
  const list = items || loadWatchlist()
  const q = idOrCode.toLowerCase()
  return list.some(
    (x) =>
      x.id.toLowerCase() === q ||
      (x.countryCode && x.countryCode.toLowerCase() === q) ||
      x.name.toLowerCase() === q
  )
}

/**
 * Haversine basit mesafe formülü (km cinsinden)
 */
function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * Verilen olayların izleme listesindeki kurallarla eşleşip eşleşmediğini kontrol eder.
 */
export function filterEventsByWatchlist(
  events: WorldEvent[],
  watchlist: WatchlistItem[]
): WorldEvent[] {
  if (!watchlist || watchlist.length === 0) return []

  return events.filter((event) => {
    return watchlist.some((item) => {
      // 1. Ülke bazlı kontrol
      if (item.type === 'country') {
        const c = event.country.toLowerCase()
        const target = item.name.toLowerCase()
        if (item.countryCode === 'TR' && ['türkiye', 'turkey', 'turkiye'].some((k) => c.includes(k))) return true
        if (item.countryCode === 'UA' && ['ukrayna', 'ukraine'].some((k) => c.includes(k))) return true
        return c.includes(target) || target.includes(c)
      }

      // 2. Geofence dairesel alan kontrolü
      if (item.type === 'geofence' && item.lat !== undefined && item.lng !== undefined && item.radiusKm) {
        const dist = distanceKm(event.lat, event.lng, item.lat, item.lng)
        return dist <= item.radiusKm
      }

      // 3. Hotspot ID kontrolü
      if (item.type === 'hotspot') {
        return event.title.toLowerCase().includes(item.name.toLowerCase())
      }

      return false
    })
  })
}
