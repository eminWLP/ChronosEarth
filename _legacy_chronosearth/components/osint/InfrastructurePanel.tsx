'use client'

import { useState, useMemo, type FC } from 'react'
import {
  STRATEGIC_INFRASTRUCTURE,
  INFRASTRUCTURE_CONFIG,
  type StrategicAsset,
  type InfrastructureType,
} from '@/lib/data/infrastructure'
import { IconGlobe, IconTarget } from '@/lib/utils/icons'

interface InfrastructurePanelProps {
  isOpen: boolean
  onClose: () => void
  onFocusAsset: (asset: StrategicAsset) => void
}

export const InfrastructurePanel: FC<InfrastructurePanelProps> = ({
  isOpen,
  onClose,
  onFocusAsset,
}) => {
  const [activeFilter, setActiveFilter] = useState<InfrastructureType | 'all'>('all')

  const filteredAssets = useMemo(() => {
    if (activeFilter === 'all') return STRATEGIC_INFRASTRUCTURE
    return STRATEGIC_INFRASTRUCTURE.filter((a) => a.type === activeFilter)
  }, [activeFilter])

  if (!isOpen) return null

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-45 bg-black/70 backdrop-blur-sm"
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Kritik Küresel Altyapı ve Nükleer Tesisler"
        className="scale-in fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-purple-500/30 bg-zinc-950/98 shadow-[0_25px_80px_rgba(0,0,0,0.9)] backdrop-blur-2xl overflow-hidden"
      >
        {/* Üst Bar */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5 bg-purple-950/20">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-400">
              <IconGlobe className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-black tracking-wider text-white uppercase">
                Kritik Küresel Altyapı &amp; Tesisler
              </h3>
              <p className="text-[9px] text-zinc-400 tracking-wide mt-0.5">
                Nükleer Güç Santralleri · Denizaltı Fiber Hatları · Stratejik Üsler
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

        {/* Filtre Sekmeleri */}
        <div className="flex items-center gap-1.5 border-b border-white/[0.06] p-3 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveFilter('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all border ${
              activeFilter === 'all'
                ? 'bg-purple-600 text-white border-purple-400'
                : 'border-white/5 bg-white/[0.02] text-zinc-400 hover:text-white'
            }`}
          >
            Tümü ({STRATEGIC_INFRASTRUCTURE.length})
          </button>
          {(['nuclear', 'submarine_cable', 'air_base', 'naval_base'] as InfrastructureType[]).map((type) => {
            const conf = INFRASTRUCTURE_CONFIG[type]
            const count = STRATEGIC_INFRASTRUCTURE.filter((a) => a.type === type).length
            const isActive = activeFilter === type
            return (
              <button
                key={type}
                onClick={() => setActiveFilter(type)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all border whitespace-nowrap ${
                  isActive
                    ? 'bg-purple-600 text-white border-purple-400'
                    : 'border-white/5 bg-white/[0.02] text-zinc-400 hover:text-white'
                }`}
              >
                <span>{conf.icon}</span>
                <span>{conf.label}</span>
                <span className="text-[10px] text-zinc-500">({count})</span>
              </button>
            )
          })}
        </div>

        {/* Varlık Listesi */}
        <div className="p-4 max-h-[60vh] overflow-y-auto space-y-2.5">
          {filteredAssets.map((asset) => {
            const conf = INFRASTRUCTURE_CONFIG[asset.type]
            return (
              <div
                key={asset.id}
                className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 hover:border-purple-500/30 hover:bg-white/[0.04] transition-all"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{conf.icon}</span>
                      <span className="text-xs font-bold text-white">{asset.name}</span>
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                          asset.status === 'RİSK ALTINDA'
                            ? 'border-red-500/50 bg-red-500/10 text-red-400 animate-pulse'
                            : asset.status === 'YÜKSEK GÜVENLİK'
                            ? 'border-yellow-500/50 bg-yellow-500/10 text-yellow-300'
                            : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                        }`}
                      >
                        {asset.status}
                      </span>
                    </div>
                    <div className="text-[10px] text-zinc-500 mt-0.5">
                      {asset.country} · {asset.lat.toFixed(2)}°, {asset.lng.toFixed(2)}°
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onFocusAsset(asset)
                      onClose()
                    }}
                    className="flex items-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-600/15 px-2.5 py-1 text-xs font-semibold text-purple-300 hover:bg-purple-600/30 hover:text-white transition-all flex-shrink-0"
                    title="Tesise odaklan"
                  >
                    <IconTarget className="h-3 w-3" />
                    <span>Odaklan</span>
                  </button>
                </div>

                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  {asset.details}
                </p>
              </div>
            )
          })}
        </div>

        {/* Alt Bar */}
        <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-3 bg-white/[0.015]">
          <span className="text-[9px] text-zinc-500 font-mono">
            {filteredAssets.length} Stratejik Tesis Listelendi
          </span>
          <button
            onClick={onClose}
            className="rounded-lg bg-purple-700 hover:bg-purple-600 px-4 py-1.5 text-xs font-bold text-white transition-all"
          >
            Kapat
          </button>
        </div>
      </div>
    </>
  )
}
