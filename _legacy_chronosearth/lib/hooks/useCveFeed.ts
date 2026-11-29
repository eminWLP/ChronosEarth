'use client'

import useSWR from 'swr'
import type { CveFeedReport } from '@/lib/api/cve'
import { FALLBACK_CVE_REPORT } from '@/lib/api/cve'

const fetcher = async (url: string): Promise<CveFeedReport> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP error: ${res.status}`)
  return res.json()
}

export function useCveFeed(enabled = true) {
  const { data, error, isLoading, isValidating, mutate } = useSWR<CveFeedReport>(
    enabled ? '/api/cve-feed' : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 600_000, // 10 dakika dedup
      refreshInterval: 900_000,  // 15 dakika polling
      fallbackData: FALLBACK_CVE_REPORT,
    }
  )

  return {
    cveReport: data ?? FALLBACK_CVE_REPORT,
    isLoading,
    isValidating,
    isError: Boolean(error),
    refreshCve: mutate,
  }
}
