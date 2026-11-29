/**
 * ChronosEarth — İstemci Tarafı Kalıcı Akıllı Önbellek (Persistent Offline Cache)
 * Kamu API'lerinin rate-limit engeline takılmasını önler, ağ kesildiğinde
 * veya yavaşladığında son bilinen geçerli istihbarat akışını anında yükler.
 * %100 Açık kaynak, tarayıcı yerel storage motorudur.
 */

import type { WorldEvent } from '@/types/event'

export interface CachedFeedPayload {
  events: WorldEvent[]
  cachedAt: number
  expiresAt: number
}

const STORAGE_KEY_EVENTS = 'chronosearth_offline_feed_v1'
const DEFAULT_TTL_MS = 1000 * 60 * 15 // 15 dakika kalıcı önbellek

export function saveFeedToStorage(events: WorldEvent[], ttlMs = DEFAULT_TTL_MS): void {
  if (typeof window === 'undefined') return
  try {
    const payload: CachedFeedPayload = {
      events: events.slice(0, 150),
      cachedAt: Date.now(),
      expiresAt: Date.now() + ttlMs,
    }
    localStorage.setItem(STORAGE_KEY_EVENTS, JSON.stringify(payload))
  } catch {
    // quota exceeded veya tarayıcı kısıtlaması durumunda sessizce yut
  }
}

export function loadFeedFromStorage(): CachedFeedPayload | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY_EVENTS)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedFeedPayload
    if (!parsed || !Array.isArray(parsed.events)) return null
    return parsed
  } catch {
    return null
  }
}

export function isOfflineCacheValid(payload: CachedFeedPayload | null): boolean {
  if (!payload) return false
  return Date.now() < payload.expiresAt && payload.events.length > 0
}
