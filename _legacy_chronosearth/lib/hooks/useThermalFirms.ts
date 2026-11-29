'use client'

import useSWR from 'swr'
import type { FirmsThermalReport } from '@/lib/api/firms'
import { FALLBACK_FIRMS_REPORT } from '@/lib/api/firms'

interface ThermalApiResponse {
  success: boolean
  data?: FirmsThermalReport
  error?: string
}

const fetcher = async (url: string): Promise<FirmsThermalReport> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('NASA FIRMS verisi alınamadı')
  const json: ThermalApiResponse = await res.json()
  return json.data ?? FALLBACK_FIRMS_REPORT
}

export function useThermalFirms(enabled = true) {
  const { data, error, isValidating, mutate } = useSWR<FirmsThermalReport>(
    enabled ? '/api/thermal-firms' : null,
    fetcher,
    {
      refreshInterval: 1000 * 60 * 15, // 15 dakikada bir güncelle
      revalidateOnFocus: false,
      dedupingInterval: 1000 * 60 * 10,
    }
  )

  return {
    thermalReport: data ?? FALLBACK_FIRMS_REPORT,
    isLoading: !error && !data,
    isError: !!error,
    isValidating,
    refreshThermal: mutate,
  }
}
