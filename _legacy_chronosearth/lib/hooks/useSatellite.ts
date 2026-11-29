'use client'

import useSWR from 'swr'
import type { SatellitePosition } from '@/lib/api/satellite'

interface SatelliteApiResponse {
  success: boolean
  data?: SatellitePosition
  error?: string
}

const fetcher = async (url: string): Promise<SatellitePosition | null> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Uydu verisi alınamadı')
  const json: SatelliteApiResponse = await res.json()
  return json.data ?? null
}

export function useSatellite(enabled = true) {
  const { data, error, isValidating, mutate } = useSWR<SatellitePosition | null>(
    enabled ? '/api/satellite' : null,
    fetcher,
    {
      refreshInterval: 8000, // 8 saniyede bir canlı pozisyon güncellemesi
      revalidateOnFocus: false,
      dedupingInterval: 4000,
    }
  )

  return {
    satellite: data,
    isLoading: !error && !data,
    isError: !!error,
    isValidating,
    refreshSatellite: mutate,
  }
}
