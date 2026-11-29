'use client'

import type { FC } from 'react'
import type { SpaceWeatherReport } from '@/lib/api/spaceWeather'
import { IconSatellite, IconSignal, IconGlobe } from '@/lib/utils/icons'

interface SpaceWeatherCardProps {
  report: SpaceWeatherReport
  onClose: () => void
  onRefresh?: () => void
  isValidating?: boolean
}

export const SpaceWeatherCard: FC<SpaceWeatherCardProps> = ({
  report,
  onClose,
  onRefresh,
  isValidating = false,
}) => {
  return (
    <aside
      aria-label="NOAA Canlı İyonosfer ve Uzay Havası Durum Kartı"
      className="fixed bottom-14 left-3 sm:left-4 z-35 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-amber-500/35 bg-zinc-950/95 p-4 shadow-[0_12px_40px_rgba(0,0,0,0.85)] backdrop-blur-xl select-none"
    >
      {/* Üst Başlık & Kontroller */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <span
            className="flex h-2.5 w-2.5 rounded-full animate-ping"
            style={{ backgroundColor: report.stormColor }}
          />
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
            UZAY HAVASI &amp; İYONOSFER
          </h3>
        </div>
        <div className="flex items-center gap-1">
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isValidating}
              className={`rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white transition-all ${
                isValidating ? 'animate-spin text-amber-400' : ''
              }`}
              title="Yenile"
              aria-label="Uzay havası verisini yenile"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                <path d="M21 2v6h-6" />
                <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
                <path d="M3 22v-6h6" />
                <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
              </svg>
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white transition-all"
            aria-label="Uzay havası kartını kapat"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Ana Metrik: Kp-Index ve Fırtına Seviyesi */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 mb-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-400">
              Gezegensel Kp İndeksi
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-black font-mono" style={{ color: report.stormColor }}>
                {report.kpIndex.toFixed(1)}
              </span>
              <span className="text-xs text-zinc-500 font-mono">/ 9.0</span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-400">
              NOAA Fırtına Ölçeği
            </span>
            <div
              className="mt-1 inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-black font-mono"
              style={{
                borderColor: `${report.stormColor}60`,
                backgroundColor: `${report.stormColor}20`,
                color: report.stormColor,
              }}
            >
              {report.stormLevel}
            </div>
          </div>
        </div>

        {/* Kp-Scale İlerleme Çubuğu */}
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(100, (report.kpIndex / 9) * 100)}%`,
              backgroundColor: report.stormColor,
            }}
          />
        </div>
      </div>

      {/* Operasyonel OSINT Etki Göstergeleri */}
      <div className="grid grid-cols-2 gap-2 text-xs mb-3">
        <div className="rounded-xl border border-white/5 bg-zinc-900/60 p-2.5">
          <span className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 uppercase mb-1">
            <IconSatellite className="h-3 w-3 text-cyan-400" />
            <span>GPS / GNSS Hassasiyeti</span>
          </span>
          <span
            className="font-bold text-[11px] font-mono"
            style={{
              color:
                report.gpsImpact === 'NORMAL'
                  ? '#10b981'
                  : report.gpsImpact === 'HAFİF BOZULMA'
                  ? '#eab308'
                  : '#ef4444',
            }}
          >
            {report.gpsImpact}
          </span>
        </div>

        <div className="rounded-xl border border-white/5 bg-zinc-900/60 p-2.5">
          <span className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 uppercase mb-1">
            <IconSignal className="h-3 w-3 text-amber-400" />
            <span>HF Telsiz Karartması</span>
          </span>
          <span
            className="font-bold text-[11px] font-mono"
            style={{
              color:
                report.radioBlackout === 'YOK'
                  ? '#10b981'
                  : report.radioBlackout === 'DÜŞÜK'
                  ? '#eab308'
                  : '#ef4444',
            }}
          >
            {report.radioBlackout}
          </span>
        </div>
      </div>

      {/* Aurora Sınırı & Zaman Bilgisi */}
      <div className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] px-2.5 py-1.5 text-[11px] text-zinc-400">
        <div className="flex items-center gap-1.5">
          <IconGlobe className="h-3.5 w-3.5 text-indigo-400" />
          <span>Aurora Görüş Enlemi:</span>
          <span className="font-mono font-bold text-zinc-200">
            ≥ {report.auroraVisibilityLat}° N
          </span>
        </div>
        <span className="text-[10px] text-zinc-500 font-mono">
          NOAA SWPC
        </span>
      </div>
    </aside>
  )
}
