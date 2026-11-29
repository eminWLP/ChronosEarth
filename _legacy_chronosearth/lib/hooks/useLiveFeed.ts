'use client'

import { useEffect, useState } from 'react'
import useSWR from 'swr'
import type { UnifiedFeedResponse, WorldEvent } from '@/types/event'
import { saveFeedToStorage, loadFeedFromStorage, isOfflineCacheValid } from '@/lib/api/offlineCache'

const fetcher = async (url: string): Promise<UnifiedFeedResponse> => {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Feed fetch failed: ${res.statusText}`)
  }
  return res.json()
}

export function useLiveFeed(refreshIntervalMs = 60_000) {
  const [offlineEvents, setOfflineEvents] = useState<WorldEvent[]>([])

  // Başlangıçta yerel kalıcı önbellekten anında doldur
  useEffect(() => {
    const cached = loadFeedFromStorage()
    if (cached && isOfflineCacheValid(cached)) {
      setOfflineEvents(cached.events)
    }
  }, [])

  const { data, error, isLoading, isValidating, mutate } = useSWR<UnifiedFeedResponse>(
    '/api/feed',
    fetcher,
    {
      refreshInterval: refreshIntervalMs,
      revalidateOnFocus: false,
      dedupingInterval: 15_000,
    }
  )

  // Ağdan yeni veri geldikçe çevrimdışı kalıcı depolamaya yaz
  useEffect(() => {
    if (data?.events && data.events.length > 0) {
      saveFeedToStorage(data.events)
    }
  }, [data])

  const events = data?.events && data.events.length > 0 ? data.events : offlineEvents

  return {
    events,
    arcs: data?.arcs || [],
    rings: data?.rings || [],
    counts: data?.counts || {
      total: events.length,
      conflict: events.filter((e) => e.category === 'conflict').length,
      diplomacy: events.filter((e) => e.category === 'diplomacy').length,
      cyber: events.filter((e) => e.category === 'cyber').length,
      disaster: events.filter((e) => e.category === 'disaster').length,
    },
    sources: data?.sources || { gdelt: false, usgs: false, eonet: false },
    generatedAt: data?.generatedAt || null,
    isLoading: isLoading && events.length === 0,
    isValidating,
    isError: !!error && events.length === 0,
    refresh: () => mutate(),
  }
}
