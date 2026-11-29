'use client'

import useSWR from 'swr'
import { useMemo } from 'react'
import type { FlightRadarReport, FlightState } from '@/types/flight'
import type { StrategicTheater } from '@/lib/api/opensky'

interface FlightApiResponse {
  success: boolean
  data?: FlightRadarReport
  error?: string
}

const fetcher = async (url: string): Promise<FlightRadarReport | null> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Uçuş telemetrisi alınamadı')
  const json: FlightApiResponse = await res.json()
  return json.data ?? null
}

export function useFlightRadar(theater: StrategicTheater = 'middle_east', enabled = true) {
  const url = enabled ? `/api/flight-radar?theater=${theater}` : null

  const { data, error, isValidating, mutate } = useSWR<FlightRadarReport | null>(
    url,
    fetcher,
    {
      refreshInterval: 1000 * 60, // 60 saniyede bir güncelle (OpenSky rate limiti)
      revalidateOnFocus: false,
      dedupingInterval: 1000 * 45,
    }
  )

  const emergencyFlights: FlightState[] = useMemo(
    () => (data?.flights ?? []).filter((f) => f.isEmergency),
    [data]
  )

  return {
    flightReport: data,
    flights: data?.flights ?? [],
    emergencyFlights,
    totalFlights: data?.totalFlights ?? 0,
    isLoading: enabled && !error && !data,
    isError: !!error,
    isValidating,
    refreshFlights: mutate,
  }
}
