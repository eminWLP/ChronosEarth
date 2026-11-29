'use client'

/**
 * SituationSummaryBar — Plain-language anlık durum özeti.
 * Sıfır emoji, %100 SVG piktogram. Liveuamap tarzı bilgi yoğunluğu.
 *
 * Hiç bağlam bilgisi olmayan biri baktığında anlayabileceği:
 * - Kaç kritik olay var?
 * - Son 1 saatte kaç yeni olay?
 * - En yoğun bölge hangisi?
 * - Genel tehdit seviyesi
 */

import { useMemo, type FC } from 'react'
import type { WorldEvent } from '@/types/event'
import { IconAlert, IconClock, IconMapPin, IconRadar } from '@/lib/utils/icons'

interface SituationSummaryBarProps {
  events: WorldEvent[]
}

function getRegionLabel(country: string, lat: number, lng: number): string {
  const c = country.toLowerCase()
  if (
    ['israil', 'filistin', 'gazze', 'lübnan', 'suriye', 'iran', 'irak', 'yemen', 'kızıldeniz'].some((k) =>
      c.includes(k)
    ) ||
    (lat >= 12 && lat <= 42 && lng >= 32 && lng <= 65)
  )
    return 'Orta Doğu'
  if (
    ['ukrayna', 'rusya', 'polonya', 'romanya'].some((k) => c.includes(k)) ||
    (lat >= 45 && lat <= 72 && lng >= 20 && lng <= 60)
  )
    return 'Doğu Avrupa'
  if (
    ['çin', 'tayvan', 'japonya', 'kore', 'myanmar'].some((k) => c.includes(k)) ||
    (lat >= 10 && lat <= 55 && lng >= 95 && lng <= 150)
  )
    return 'Asya-Pasifik'
  if (lat >= 35 && lat <= 72 && lng >= -15 && lng <= 30) return 'Avrupa'
  if (lat >= -35 && lat <= 37 && lng >= -20 && lng <= 52) return 'Afrika'
  if (lng < -30) return 'Amerika'
  return 'Küresel'
}

export const SituationSummaryBar: FC<SituationSummaryBarProps> = ({ events }) => {
  const summary = useMemo(() => {
    if (!events.length) return null

    const ONE_HOUR = 60 * 60 * 1000

    const critical = events.filter((e) => e.severity === 3)
    const recentEvents = events.filter((e) => Date.now() - new Date(e.timestamp).getTime() < ONE_HOUR)

    // En yoğun bölgeyi bul
    const regionCounts: Record<string, number> = {}
    for (const e of events) {
      const region = getRegionLabel(e.country, e.lat, e.lng)
      regionCounts[region] = (regionCounts[region] || 0) + e.severity
    }
    const hotRegion = Object.entries(regionCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—'

    // Genel tehdit seviyesi
    const criticalRatio = critical.length / Math.max(events.length, 1)
    let threatLevel: { label: string; color: string; bg: string; pulse: boolean }
    if (criticalRatio >= 0.3 || critical.length >= 5) {
      threatLevel = { label: 'YÜKSEK', color: '#ef4444', bg: 'rgba(239,68,68,0.10)', pulse: true }
    } else if (criticalRatio >= 0.1 || critical.length >= 2) {
      threatLevel = { label: 'ORTA', color: '#eab308', bg: 'rgba(234,179,8,0.08)', pulse: false }
    } else {
      threatLevel = { label: 'DÜŞÜK', color: '#22c55e', bg: 'rgba(34,197,94,0.08)', pulse: false }
    }

    return { critical: critical.length, recent: recentEvents.length, hotRegion, threatLevel }
  }, [events])

  if (!summary) return null

  return (
    <div
      className="fixed bottom-16 left-1/2 z-25 -translate-x-1/2 pointer-events-none"
      aria-label="Anlık Durum Özeti"
      role="status"
      aria-live="polite"
    >
      <div
        className="flex items-center gap-0 rounded-2xl border border-white/10 shadow-2xl backdrop-blur-xl overflow-hidden"
        style={{ background: 'rgba(8,12,22,0.90)' }}
      >
        {/* Tehdit Seviyesi */}
        <div
          className="flex items-center gap-2 px-4 py-2.5 border-r border-white/[0.07]"
          style={{ background: summary.threatLevel.bg }}
        >
          <IconAlert
            className={`h-4 w-4 flex-shrink-0 ${summary.threatLevel.pulse ? 'animate-pulse' : ''}`}
            style={{ color: summary.threatLevel.color }}
          />
          <div className="flex flex-col leading-none">
            <span className="text-[8px] font-bold uppercase tracking-widest text-zinc-500 font-mono">TEHDİT</span>
            <span className="text-[11px] font-black tracking-wider font-mono" style={{ color: summary.threatLevel.color }}>
              {summary.threatLevel.label}
            </span>
          </div>
        </div>

        {/* Kritik Olay Sayısı */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-r border-white/[0.07]">
          <span className="relative flex h-4 w-4 flex-shrink-0 items-center justify-center">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-40" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-[8px] font-bold uppercase tracking-widest text-zinc-500 font-mono">KRİTİK</span>
            <span className="text-[13px] font-black text-red-400 tabular-nums font-mono">
              {summary.critical > 0 ? `${summary.critical} olay` : 'Yok'}
            </span>
          </div>
        </div>

        {/* Son 1 saatte yeni */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-r border-white/[0.07]">
          <IconClock className="h-4 w-4 flex-shrink-0 text-blue-400" />
          <div className="flex flex-col leading-none">
            <span className="text-[8px] font-bold uppercase tracking-widest text-zinc-500 font-mono">SON 1 SAAT</span>
            <span className="text-[13px] font-black text-blue-300 tabular-nums font-mono">
              {summary.recent > 0 ? `${summary.recent} yeni` : 'Yeni yok'}
            </span>
          </div>
        </div>

        {/* En sıcak bölge */}
        <div className="flex items-center gap-2 px-4 py-2.5">
          <IconMapPin className="h-4 w-4 flex-shrink-0 text-amber-400" />
          <div className="flex flex-col leading-none">
            <span className="text-[8px] font-bold uppercase tracking-widest text-zinc-500 font-mono">EN YOĞUN</span>
            <span className="text-[11px] font-bold text-amber-300 max-w-[90px] truncate font-mono">
              {summary.hotRegion}
            </span>
          </div>
        </div>

        {/* Canlı sinyal göstergesi */}
        <div className="flex items-center gap-1.5 px-3 py-2.5 border-l border-white/[0.07]">
          <IconRadar className="h-3.5 w-3.5 text-green-400 animate-spin" style={{ animationDuration: '5s' }} />
          <span className="text-[8px] font-bold uppercase tracking-widest text-green-500 font-mono">CANLI</span>
        </div>
      </div>
    </div>
  )
}
