'use client'

import { useState, useEffect, type FC } from 'react'

export type TimeRangeHours = 1 | 6 | 12 | 24 | 72 | 168 | 'all'

interface TimelineSliderProps {
  selectedRange: TimeRangeHours
  onSelectRange: (range: TimeRangeHours) => void
  totalFiltered: number
  onExportGeoJSON?: () => void
  onExportCSV?: () => void
}

const RANGES: Array<{ value: TimeRangeHours; label: string; shortLabel: string }> = [
  { value: 1, label: 'Son 1 Saat', shortLabel: '1S' },
  { value: 6, label: 'Son 6 Saat', shortLabel: '6S' },
  { value: 12, label: 'Son 12 Saat', shortLabel: '12S' },
  { value: 24, label: 'Son 24 Saat', shortLabel: '24S' },
  { value: 72, label: 'Son 3 Gün', shortLabel: '3G' },
  { value: 168, label: 'Son 7 Gün', shortLabel: '7G' },
  { value: 'all', label: 'Tüm Olaylar', shortLabel: 'Tümü' },
]

export const TimelineSlider: FC<TimelineSliderProps> = ({
  selectedRange,
  onSelectRange,
  totalFiltered,
  onExportGeoJSON,
  onExportCSV,
}) => {
  const [isPlaying, setIsPlaying] = useState(false)

  // Otomatik Zaman Taraması (Playback Engine)
  useEffect(() => {
    if (!isPlaying) return

    const timer = setInterval(() => {
      const currentIndex = RANGES.findIndex((r) => r.value === selectedRange)
      const nextIndex = (currentIndex + 1) % RANGES.length
      onSelectRange(RANGES[nextIndex].value)
    }, 2500)

    return () => clearInterval(timer)
  }, [isPlaying, selectedRange, onSelectRange])

  return (
    <div
      role="region"
      aria-label="Zaman Makinesi Çizelgesi"
      className="fixed bottom-9 left-1/2 z-30 -translate-x-1/2 flex items-center gap-1 rounded-full border border-white/[0.08] bg-zinc-950/90 px-2 py-1 shadow-2xl backdrop-blur-xl"
    >
      {/* Oynat / Durdur Butonu */}
      <button
        onClick={() => setIsPlaying((prev) => !prev)}
        className={`flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold transition-all border ${
          isPlaying
            ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300 animate-pulse'
            : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/10'
        }`}
        title={isPlaying ? 'Zaman taramasını duraklat' : 'Zaman taramasını otomatik oynat'}
        aria-label={isPlaying ? 'Zamanı duraklat' : 'Zamanı oynat'}
      >
        <span>{isPlaying ? '⏸' : '▶'}</span>
        <span className="hidden sm:inline">{isPlaying ? 'Durdur' : 'Oynat'}</span>
      </button>

      {/* İkon + Etiket */}
      <div className="flex items-center gap-1.5 px-2 border-r border-white/[0.07] text-[9px] font-bold text-zinc-600 uppercase tracking-wider">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3 w-3 text-blue-500">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        <span className="hidden md:inline">Zaman</span>
      </div>

      {/* Aralık Butonları */}
      <div className="flex items-center gap-0.5">
        {RANGES.map((r) => {
          const isActive = selectedRange === r.value
          return (
            <button
              key={r.value.toString()}
              onClick={() => {
                setIsPlaying(false)
                onSelectRange(r.value)
              }}
              aria-pressed={isActive}
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                  : 'text-zinc-500 hover:bg-white/8 hover:text-zinc-300'
              }`}
            >
              <span className="sm:hidden">{r.shortLabel}</span>
              <span className="hidden sm:inline">{r.label}</span>
            </button>
          )
        })}
      </div>

      {/* Sayaç */}
      <div className="hidden lg:flex items-center pl-2 border-l border-white/[0.07]">
        <span className="text-[10px] font-mono font-bold text-blue-400 tabular-nums">
          {totalFiltered}
        </span>
        <span className="text-[9px] text-zinc-700 ml-1">olay</span>
      </div>

      {/* Dışa Aktar (GeoJSON / CSV) */}
      {(onExportGeoJSON || onExportCSV) && (
        <div className="flex items-center gap-1 pl-1.5 border-l border-white/[0.07]">
          {onExportGeoJSON && (
            <button
              onClick={onExportGeoJSON}
              title="Filtrelenmiş Olayları GeoJSON Olarak İndir (QGIS / ArcGIS)"
              className="rounded-full bg-white/[0.04] hover:bg-white/10 px-1.5 py-0.5 text-[9px] font-mono font-bold text-zinc-400 hover:text-cyan-300 border border-white/5 transition-colors"
            >
              GEOJSON
            </button>
          )}
          {onExportCSV && (
            <button
              onClick={onExportCSV}
              title="Filtrelenmiş Olayları CSV Olarak İndir (Excel)"
              className="rounded-full bg-white/[0.04] hover:bg-white/10 px-1.5 py-0.5 text-[9px] font-mono font-bold text-zinc-400 hover:text-emerald-300 border border-white/5 transition-colors"
            >
              CSV
            </button>
          )}
        </div>
      )}
    </div>
  )
}
