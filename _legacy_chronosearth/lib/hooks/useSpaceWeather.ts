'use client'

import useSWR from 'swr'
import type { SpaceWeatherReport } from '@/lib/api/spaceWeather'

interface SpaceWeatherApiResponse {
  success: boolean
  data?: SpaceWeatherReport
  error?: string
}

const fetcher = async (url: string): Promise<SpaceWeatherReport | null> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Uzay havası verisi alınamadı')
  const json: SpaceWeatherApiResponse = await res.json()
  return json.data ?? null
}

export function useSpaceWeather(enabled = true) {
  const { data, error, isValidating, mutate } = useSWR<SpaceWeatherReport | null>(
    enabled ? '/api/space-weather' : null,
    fetcher,
    {
      refreshInterval: 1000 * 60 * 5, // 5 dakikada bir güncelle
      revalidateOnFocus: false,
      dedupingInterval: 1000 * 60 * 2,
    }
  )

  return {
    spaceWeather: data,
    isLoading: !error && !data,
    isError: !!error,
    isValidating,
    refreshSpaceWeather: mutate,
  }
}
