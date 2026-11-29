import { describe, it, expect, beforeEach } from 'vitest'
import {
  loadWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  isItemWatched,
  filterEventsByWatchlist,
  type WatchlistItem,
} from '@/lib/utils/watchlist'
import type { WorldEvent } from '@/types/event'

const MOCK_EVENTS: WorldEvent[] = [
  {
    id: 'ev-1',
    title: 'Ankara Güvenlik Zirvesi',
    description: 'Açıklama',
    category: 'diplomacy',
    severity: 2,
    lat: 39.9,
    lng: 32.8,
    country: 'Türkiye',
    source: 'GDELT',
    timestamp: '2026-11-14T10:00:00Z',
  },
  {
    id: 'ev-2',
    title: 'Kyiv İHA Saldırısı',
    description: 'Açıklama',
    category: 'conflict',
    severity: 3,
    lat: 50.4,
    lng: 30.5,
    country: 'Ukrayna',
    source: 'GDELT',
    timestamp: '2026-11-14T10:00:00Z',
  },
  {
    id: 'ev-3',
    title: 'Tokyo Depremi',
    description: 'Açıklama',
    category: 'disaster',
    severity: 1,
    lat: 35.6,
    lng: 139.6,
    country: 'Japonya',
    source: 'USGS',
    timestamp: '2026-11-14T10:00:00Z',
  },
]

describe('Watchlist / Geofencing Engine', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('varsayılan olarak DEFAULT_WATCHLIST yüklenmeli', () => {
    const list = loadWatchlist()
    expect(list.length).toBeGreaterThan(0)
    expect(isItemWatched('TR', list)).toBe(true)
  })

  it('yeni ülke veya bölge eklenebilmeli ve silinebilmeli', () => {
    const updated = addToWatchlist({
      id: 'wl-jp',
      name: 'Japonya',
      type: 'country',
      countryCode: 'JP',
    })
    expect(isItemWatched('JP', updated)).toBe(true)

    const afterRemove = removeFromWatchlist('wl-jp')
    expect(isItemWatched('JP', afterRemove)).toBe(false)
  })

  it('filterEventsByWatchlist izlenen bölgelere düşen olayları filtrelemeli', () => {
    const customList: WatchlistItem[] = [
      { id: 'wl-1', name: 'Türkiye', type: 'country', countryCode: 'TR', addedAt: Date.now() },
    ]
    const filtered = filterEventsByWatchlist(MOCK_EVENTS, customList)
    expect(filtered.length).toBe(1)
    expect(filtered[0].id).toBe('ev-1')
  })
})
