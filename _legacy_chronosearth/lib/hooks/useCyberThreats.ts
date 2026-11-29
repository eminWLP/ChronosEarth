'use client'

import useSWR from 'swr'
import type { CyberThreatReport } from '@/lib/api/cyber'

interface CyberApiResponse {
  success: boolean
  data?: CyberThreatReport
  error?: string
}

const fetcher = async (url: string): Promise<CyberThreatReport | null> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Siber tehdit verisi alınamadı')
  const json: CyberApiResponse = await res.json()
  return json.data ?? null
}

export function useCyberThreats(enabled = true) {
  const { data, error, isValidating, mutate } = useSWR<CyberThreatReport | null>(
    enabled ? '/api/cyber-threats' : null,
    fetcher,
    {
      refreshInterval: 1000 * 60 * 10, // 10 dakikada bir güncelle
      revalidateOnFocus: false,
      dedupingInterval: 1000 * 60 * 5,
    }
  )

  return {
    cyberReport: data,
    isLoading: !error && !data,
    isError: !!error,
    isValidating,
    refreshCyberThreats: mutate,
  }
}
