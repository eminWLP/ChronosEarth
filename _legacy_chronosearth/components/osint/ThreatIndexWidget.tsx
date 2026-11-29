'use client'

import { useState, useMemo, type FC } from 'react'
import type { WorldEvent } from '@/types/event'
import { calculateThreatIndex } from '@/lib/utils/threatIndex'
import { IconConflict, IconCyber, IconDisaster } from '@/lib/utils/icons'

interface ThreatIndexWidgetProps {
  events: WorldEvent[]
  defconMode?: boolean
}

export const ThreatIndexWidget: FC<ThreatIndexWidgetProps> = ({ events, defconMode = false }) => {
  const [isOpen, setIsOpen] = useState(false)

  const threat = useMemo(() => {
    return calculateThreatIndex(events)
  }, [events])

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs backdrop-blur-xl transition-all shadow-md ${
          defconMode
            ? 'border-red-500/60 bg-red-950/80 text-red-200 animate-pulse'
            : `border-white/10 bg-zinc-950/85 hover:border-white/20 text-zinc-300`
        }`}
        title="Küresel Tehdit Endeksi Analizini Görüntüle"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-1.5 font-bold font-mono text-[11px]">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: threat.color,
              boxShadow: `0 0 8px ${threat.color}`,
            }}
          />
          <span className="text-zinc-500 text-[10px] hidden xl:inline">TEHDİT:</span>
          <span style={{ color: threat.color }}>{threat.score}</span>
          <span className="text-[9px] text-zinc-600">/100</span>
        </div>

        <span
          className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded border"
          style={{
            borderColor: `${threat.color}40`,
            backgroundColor: `${threat.color}15`,
            color: threat.color,
          }}
        >
          {threat.level}
        </span>
      </button>

      {/* Popover Analiz Kartı */}
      {isOpen && (
        <>
          <div
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-40"
            aria-hidden="true"
          />
          <div
            className="scale-in absolute right-0 top-full mt-2 z-50 w-72 rounded-2xl border border-white/10 bg-zinc-950/98 p-4 shadow-[0_15px_50px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
            role="region"
            aria-label="Küresel Tehdit Endeksi Detay Analizi"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: threat.color }} />
                <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                  Küresel Tehdit Matrisi
                </h4>
              </div>
              <span className="font-mono font-black text-sm" style={{ color: threat.color }}>
                {threat.score} / 100
              </span>
            </div>

            <p className="text-[11px] text-zinc-400 leading-relaxed mb-3">
              {threat.summary}
            </p>

            {/* Ağırlık Dağılım Çubukları */}
            <div className="space-y-2 mb-3 text-xs">
              <div>
                <div className="flex justify-between text-[10px] text-zinc-400 mb-0.5">
                  <span className="flex items-center gap-1.5">
                    <IconConflict className="h-3 w-3 text-red-400" />
                    <span>Jeopolitik &amp; Çatışma</span>
                  </span>
                  <span className="font-mono text-red-400">{threat.conflictWeight} pt</span>
                </div>
                <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-red-500 rounded-full"
                    style={{ width: `${Math.min(100, (threat.conflictWeight / 60) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[10px] text-zinc-400 mb-0.5">
                  <span className="flex items-center gap-1.5">
                    <IconCyber className="h-3 w-3 text-yellow-400" />
                    <span>Siber Tehdit &amp; APT</span>
                  </span>
                  <span className="font-mono text-yellow-400">{threat.cyberWeight} pt</span>
                </div>
                <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-yellow-400 rounded-full"
                    style={{ width: `${Math.min(100, (threat.cyberWeight / 40) * 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[10px] text-zinc-400 mb-0.5">
                  <span className="flex items-center gap-1.5">
                    <IconDisaster className="h-3 w-3 text-orange-400" />
                    <span>Sismik &amp; Doğal Afet</span>
                  </span>
                  <span className="font-mono text-orange-400">{threat.disasterWeight} pt</span>
                </div>
                <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-orange-400 rounded-full"
                    style={{ width: `${Math.min(100, (threat.disasterWeight / 30) * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-white/10 pt-2 flex items-center justify-between text-[10px] text-zinc-500 font-mono">
              <span>{threat.criticalEventsCount} Kritik Seviye 3</span>
              <span>Palantir / OSINT Algoritması</span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
