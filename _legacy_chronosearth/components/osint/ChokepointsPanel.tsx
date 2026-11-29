'use client'

import { useMemo, type FC } from 'react'
import type { WorldEvent } from '@/types/event'
import { analyzeChokepoints, type ChokepointStatus } from '@/lib/data/chokepoints'
import { IconTarget, IconOil, IconShip, IconMapPin } from '@/lib/utils/icons'

interface ChokepointsPanelProps {
  events: WorldEvent[]
  isOpen: boolean
  onClose: () => void
  onFocusChokepoint: (cp: ChokepointStatus) => void
}

export const ChokepointsPanel: FC<ChokepointsPanelProps> = ({
  events,
  isOpen,
  onClose,
  onFocusChokepoint,
}) => {
  const analyzedList = useMemo(() => {
    return analyzeChokepoints(events).sort((a, b) => b.criticalCount - a.criticalCount || b.incidentCount - a.incidentCount)
  }, [events])

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-45 bg-black/70 backdrop-blur-sm"
        aria-hidden="true"
      />

      {/* Modal / Sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Stratejik Boğazlar ve Deniz Geçitleri Monitörü"
        className="scale-in fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-cyan-500/30 bg-zinc-950/98 shadow-[0_25px_80px_rgba(0,0,0,0.9)] backdrop-blur-2xl overflow-hidden"
      >
        {/* Üst Bar */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5 bg-cyan-950/20">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <circle cx="12" cy="5" r="3" />
                <line x1="12" y1="22" x2="12" y2="8" />
                <path d="M5 12H2a10 10 0 0 0 20 0h-3" />
              </svg>
            </div>
            <div>
              <h3 className="text-xs font-black tracking-wider text-white uppercase">
                Stratejik Deniz Boğazları &amp; Geçitleri
              </h3>
              <p className="text-[9px] text-zinc-400 tracking-wide mt-0.5">
                Küresel Enerji &amp; Ticaret Güzergahları Gerilim Takibi
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Kapat"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Liste */}
        <div className="p-4 max-h-[68vh] overflow-y-auto space-y-2.5">
          {analyzedList.map((cp) => (
            <div
              key={cp.id}
              className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 hover:border-cyan-500/30 hover:bg-white/[0.04] transition-all"
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{cp.name}</span>
                    <span
                      className="text-[9px] font-bold px-2 py-0.5 rounded-full border"
                      style={{
                        backgroundColor: `${cp.color}15`,
                        borderColor: `${cp.color}50`,
                        color: cp.color,
                      }}
                    >
                      {cp.threatLevel}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-0.5">
                    {cp.region} · {cp.lat.toFixed(2)}°, {cp.lng.toFixed(2)}°
                  </div>
                </div>

                <button
                  onClick={() => {
                    onFocusChokepoint(cp)
                    onClose()
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-600/15 px-2.5 py-1 text-xs font-semibold text-cyan-300 hover:bg-cyan-600/30 hover:text-white transition-all flex-shrink-0"
                  title="Boğaza uç"
                >
                  <IconTarget className="h-3 w-3" />
                  <span>Odaklan</span>
                </button>
              </div>

              <p className="text-[11px] text-zinc-400 leading-relaxed mb-2">
                {cp.significance}
              </p>

              {/* Parametre Çipleri */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                {cp.oilTransitShare && (
                  <span className="flex items-center gap-1 rounded-md border border-white/5 bg-zinc-900/80 px-2 py-0.5 font-mono text-zinc-300">
                    <IconOil className="h-3 w-3 text-amber-400" />
                    <span>{cp.oilTransitShare}</span>
                  </span>
                )}
                {cp.dailyVessels && (
                  <span className="flex items-center gap-1 rounded-md border border-white/5 bg-zinc-900/80 px-2 py-0.5 font-mono text-zinc-400">
                    <IconShip className="h-3 w-3 text-cyan-400" />
                    <span>{cp.dailyVessels}</span>
                  </span>
                )}
                <span className="flex items-center gap-1 rounded-md border border-white/5 bg-zinc-900/80 px-2 py-0.5 font-mono text-cyan-400">
                  <IconMapPin className="h-3 w-3" />
                  <span>{cp.incidentCount} kriz olayı (&lt;{cp.monitoringRadiusKm} km)</span>
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Alt Bar */}
        <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-3 bg-white/[0.015]">
          <span className="text-[9px] text-zinc-500 font-mono">
            8 Stratejik Deniz Boğazı Aktif İzleniyor
          </span>
          <button
            onClick={onClose}
            className="rounded-lg bg-cyan-700/80 hover:bg-cyan-600 px-4 py-1.5 text-xs font-bold text-white transition-all"
          >
            Tamam
          </button>
        </div>
      </div>
    </>
  )
}
