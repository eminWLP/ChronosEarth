import { describe, it, expect, beforeEach } from 'vitest'
import {
  saveFeedToStorage,
  loadFeedFromStorage,
  isOfflineCacheValid,
  type CachedFeedPayload,
} from '@/lib/api/offlineCache'
import type { WorldEvent } from '@/types/event'

const MOCK_EVENTS: WorldEvent[] = [
  {
    id: 'off-1',
    title: 'Önbellek Olayı 1',
    description: 'Test',
    category: 'conflict',
    severity: 2,
    lat: 30,
    lng: 35,
    country: 'Orta Doğu',
    source: 'GDELT',
    timestamp: '2026-11-14T12:00:00Z',
  },
]

describe('Offline Storage Cache', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('verileri localStorage içine başarıyla kaydetmeli ve okumalı', () => {
    saveFeedToStorage(MOCK_EVENTS, 60000)
    const loaded = loadFeedFromStorage()

    expect(loaded).not.toBeNull()
    expect(loaded?.events).toHaveLength(1)
    expect(loaded?.events[0].id).toBe('off-1')
  })

  it('isOfflineCacheValid süresi dolmamış önbelleği geçerli saymalı', () => {
    const validPayload: CachedFeedPayload = {
      events: MOCK_EVENTS,
      cachedAt: Date.now(),
      expiresAt: Date.now() + 10000,
    }
    expect(isOfflineCacheValid(validPayload)).toBe(true)

    const expiredPayload: CachedFeedPayload = {
      events: MOCK_EVENTS,
      cachedAt: Date.now() - 20000,
      expiresAt: Date.now() - 5000,
    }
    expect(isOfflineCacheValid(expiredPayload)).toBe(false)
  })
})
