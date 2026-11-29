'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import type { WorldEvent } from '@/types/event'
import { createGeoWorker, type GeoWorkerPayload, type GeoWorkerResult } from '@/lib/workers/geoWorker'

interface UseGeoWorkerOptions {
  events: WorldEvent[]
  activeCategory: string
  minSeverity: number
  timeRangeHours: number | 'all'
  countryCode?: string | null
  searchQuery?: string
}

export function useGeoWorker({
  events,
  activeCategory,
  minSeverity,
  timeRangeHours,
  countryCode,
  searchQuery,
}: UseGeoWorkerOptions): {
  filteredEvents: WorldEvent[]
  threatScore: number
  computationTimeMs: number
  isWorkerActive: boolean
} {
  const [workerResult, setWorkerResult] = useState<GeoWorkerResult | null>(null)
  const workerRef = useRef<Worker | null>(null)
  const [isWorkerActive, setIsWorkerActive] = useState<boolean>(false)

  // Worker örneğini başlat
  useEffect(() => {
    if (typeof window === 'undefined') return

    const worker = createGeoWorker()
    if (worker) {
      workerRef.current = worker
      setIsWorkerActive(true)

      worker.onmessage = (e: MessageEvent<GeoWorkerResult>) => {
        setWorkerResult(e.data)
      }

      return () => {
        worker.terminate()
        workerRef.current = null
      }
    }
  }, [])

  // Web Worker'a veri gönder
  useEffect(() => {
    if (workerRef.current && events.length > 0) {
      const payload: GeoWorkerPayload = {
        events,
        activeCategory,
        minSeverity,
        timeRangeHours,
        countryCode: countryCode || null,
        searchQuery,
      }
      workerRef.current.postMessage(payload)
    }
  }, [events, activeCategory, minSeverity, timeRangeHours, countryCode, searchQuery])

  // Fallback (Worker hazır değilse veya SSR ortamındaysa)
  const fallbackResult = useMemo(() => {
    const start = performance.now()
    const now = Date.now()
    const q = (searchQuery || '').trim().toLowerCase()

    const filtered = events.filter((ev) => {
      if (activeCategory !== 'all' && ev.category !== activeCategory) return false
      if (ev.severity < minSeverity) return false

      if (timeRangeHours !== 'all') {
        const diffHours = (now - new Date(ev.timestamp).getTime()) / (1000 * 60 * 60)
        if (diffHours > Number(timeRangeHours)) return false
      }

      if (countryCode && countryCode !== 'all') {
        const c = ev.country.toLowerCase()
        if (!c.includes(countryCode.toLowerCase())) return false
      }

      if (q) {
        const match =
          ev.title.toLowerCase().includes(q) ||
          ev.country.toLowerCase().includes(q) ||
          ev.source.toLowerCase().includes(q)
        if (!match) return false
      }

      return true
    })

    const threatScore = Math.min(
      100,
      Math.round(filtered.length * 1.5 + filtered.filter((x) => x.severity === 3).length * 6)
    )
    const end = performance.now()

    return {
      filteredEvents: filtered,
      threatScore,
      computationTimeMs: Number((end - start).toFixed(2)),
      categoryCounts: { conflict: 0, diplomacy: 0, cyber: 0, disaster: 0 },
    }
  }, [events, activeCategory, minSeverity, timeRangeHours, countryCode, searchQuery])

  const result = workerResult || fallbackResult

  return {
    filteredEvents: result.filteredEvents,
    threatScore: result.threatScore,
    computationTimeMs: result.computationTimeMs,
    isWorkerActive,
  }
}
