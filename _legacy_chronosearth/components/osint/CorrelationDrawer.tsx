'use client'

import type { FC } from 'react'
import type { WorldEvent } from '@/types/event'
import { CATEGORY_LABELS } from '@/types/event'
import { getCategoryColor } from '@/lib/utils/categoryColors'
import { calculateGeoDistance } from '@/lib/utils/geoDistance'
import { formatRelativeTime } from '@/lib/utils/formatters'
import { IconMapPin } from '@/lib/utils/icons'

interface CorrelationDrawerProps {
  primaryEvent: WorldEvent
  secondaryEvent: WorldEvent
  onClose: () => void
}

export const CorrelationDrawer: FC<CorrelationDrawerProps> = ({
  primaryEvent,
  secondaryEvent,
  onClose,
}) => {
  const distance = calculateGeoDistance(
    primaryEvent.lat,
    primaryEvent.lng,
    secondaryEvent.lat,
    secondaryEvent.lng
  )

  const timeDiffMs = Math.abs(
    new Date(primaryEvent.timestamp).getTime() - new Date(secondaryEvent.timestamp).getTime()
  )
  const timeDiffHours = Math.round(timeDiffMs / (1000 * 60 * 60))

  const sameCountry = primaryEvent.country.toLowerCase() === secondaryEvent.country.toLowerCase()
  const sameCategory = primaryEvent.category === secondaryEvent.category

  return (
    <div
      role="region"
      aria-label="Taktiksel Olay Korelasyonu ve Mesafe Analizi"
      className="slide-in-bottom fixed bottom-10 left-1/2 -translate-x-1/2 z-35 w-[94vw] sm:w-[520px] max-w-full rounded-2xl border border-cyan-500/25 bg-zinc-950/96 p-4 shadow-[0_12px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl"
    >
      {/* Üst Bar */}
      <div className="flex items-center justify-between border-b border-white/[0.07] pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75 animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
          </span>
          <h3 className="text-[10px] font-black uppercase tracking-widest text-cyan-400">
            Jeopolitik Korelasyon &amp; Mesafe Analizi
          </h3>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1 text-zinc-600 hover:bg-white/8 hover:text-white transition-colors"
          aria-label="Korelasyon panelini kapat"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Olay Karşılaştırma */}
      <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
        {[
          { event: primaryEvent, label: 'Hedef A' },
          { event: secondaryEvent, label: 'Hedef B' },
        ].map(({ event, label }) => (
          <div key={label} className="rounded-xl border border-white/8 bg-white/[0.03] p-2.5">
            <div className="flex items-center justify-between mb-1.5">
              <span
                className="text-[9px] font-black uppercase tracking-wider"
                style={{ color: getCategoryColor(event.category) }}
              >
                {label} · {CATEGORY_LABELS[event.category]}
              </span>
              <span className="text-[9px] text-zinc-600">
                {formatRelativeTime(event.timestamp)}
              </span>
            </div>
            <div className="font-semibold text-zinc-200 line-clamp-2 text-[11px] mb-1 leading-snug">
              {event.title}
            </div>
            <div className="flex items-center gap-1 text-[9px] text-zinc-500">
              <IconMapPin className="h-3 w-3 text-cyan-400" />
              <span>{event.country}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Metrik Kutuları */}
      <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-xl bg-cyan-950/15 border border-cyan-500/15 text-center">
        <div>
          <div className="text-[9px] text-zinc-600 mb-0.5">Jeodezik Mesafe</div>
          <div className="font-mono font-black text-cyan-300 text-sm tabular-nums">
            {distance.km.toLocaleString('tr-TR')} km
          </div>
          <div className="text-[9px] text-zinc-600 font-mono">
            {distance.nauticalMiles.toLocaleString('tr-TR')} NM
          </div>
        </div>

        <div>
          <div className="text-[9px] text-zinc-600 mb-0.5">Kerteriz / Yön</div>
          <div className="font-mono font-black text-yellow-300 text-sm tabular-nums">
            {distance.bearingDegrees}° {distance.compassDirection}
          </div>
          <div className="text-[9px] text-zinc-600">Pusula Açısı</div>
        </div>

        <div>
          <div className="text-[9px] text-zinc-600 mb-0.5">Zaman Farkı</div>
          <div className="font-mono font-black text-white text-sm tabular-nums">
            {timeDiffHours}S
          </div>
          <div className="text-[9px] text-zinc-600">
            {timeDiffHours < 24 ? 'Eşzamanlı' : `${Math.round(timeDiffHours / 24)}G`}
          </div>
        </div>
      </div>

      {/* Korelasyon Çıkarımı */}
      <div className="mt-2.5 flex items-center justify-between text-[10px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          {sameCountry && (
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-emerald-400 border border-emerald-500/25 text-[9px] font-semibold">
              Aynı Ülke ({primaryEvent.country})
            </span>
          )}
          {sameCategory && (
            <span className="rounded-md bg-blue-500/15 px-2 py-0.5 text-blue-400 border border-blue-500/25 text-[9px] font-semibold">
              Aynı Kategori ({CATEGORY_LABELS[primaryEvent.category]})
            </span>
          )}
          {!sameCountry && !sameCategory && (
            <span className="text-zinc-600 text-[9px]">
              Farklı coğrafya ve harekat alanı korelasyonu.
            </span>
          )}
        </div>

        <button
          onClick={onClose}
          className="text-[10px] font-bold text-cyan-500 hover:text-cyan-300 transition-colors ml-2 flex-shrink-0"
        >
          Sıfırla →
        </button>
      </div>
    </div>
  )
}
