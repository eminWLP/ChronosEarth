'use client'

/**
 * Faz 21 — RSS/ATOM Haber Akışı SWR Kancası
 * Panel açıkken lazy-load; 10 dk yenileme aralığı.
 */

import useSWR from 'swr'
import type { NewsRssReport } from '@/lib/api/newsRss'
import { FALLBACK_NEWS_REPORT } from '@/lib/api/newsRss'

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export function useNewsRss(enabled: boolean) {
  const { data, isValidating, mutate } = useSWR<NewsRssReport>(
    enabled ? '/api/news-rss' : null,
    fetcher,
    {
      refreshInterval: 600_000, // 10 dakika
      revalidateOnFocus: false,
      dedupingInterval: 60_000,
      fallbackData: FALLBACK_NEWS_REPORT,
    }
  )

  return {
    newsReport: data ?? FALLBACK_NEWS_REPORT,
    isValidating,
    refreshNewsRss: mutate,
  }
}
