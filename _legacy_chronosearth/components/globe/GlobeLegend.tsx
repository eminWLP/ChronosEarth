'use client'

/**
 * GlobeLegend — Küre üzerindeki noktaların ne anlama geldiğini
 * açıklayan kalıcı, küçük ve sade efsane (legend) kutusu.
 * Sıfır emoji, %100 profesyonel vektör piktogramlar.
 */

import type { FC } from 'react'
import {
  IconConflict,
  IconDiplomacy,
  IconCyber,
  IconDisaster,
  IconRadar,
} from '@/lib/utils/icons'

interface GlobeLegendProps {
  className?: string
}

const CATEGORY_LEGEND = [
  { color: '#ef4444', label: 'Çatışma / Askeri', Icon: IconConflict },
  { color: '#3b82f6', label: 'Diplomasi / İttifak', Icon: IconDiplomacy },
  { color: '#eab308', label: 'Siber Saldırı / C2', Icon: IconCyber },
  { color: '#f97316', label: 'Doğal Afet / Termal', Icon: IconDisaster },
]

const SEVERITY_LEGEND = [
  { size: 6, label: 'Rutin bilgi', color: '#71717a' },
  { size: 9, label: 'Önemli olay', color: '#eab308' },
  { size: 13, label: 'Kritik tehdit', color: '#ef4444', pulse: true },
]

export const GlobeLegend: FC<GlobeLegendProps> = ({ className = '' }) => {
  return (
    <div
      className={`fixed bottom-16 left-4 z-25 select-none ${className}`}
      aria-label="Küre Gösterge Anahtarı"
      role="complementary"
    >
      <div className="rounded-xl border border-white/[0.08] bg-zinc-950/92 p-3 shadow-xl backdrop-blur-xl w-[184px]">
        {/* Başlık */}
        <div className="mb-2.5 flex items-center justify-between border-b border-white/[0.06] pb-1.5">
          <span className="text-[9px] font-black uppercase tracking-[0.14em] text-zinc-400 font-mono">
            GÖSTERGE REHBERİ
          </span>
          <span className="h-1.5 w-1.5 rounded-full bg-blue-400" aria-hidden="true" />
        </div>

        {/* Renk → Kategori */}
        <div className="mb-3 space-y-1.5">
          {CATEGORY_LEGEND.map(({ color, label, Icon }) => (
            <div key={label} className="flex items-center gap-2">
              <span
                className="flex h-4 w-4 items-center justify-center rounded flex-shrink-0"
                style={{ backgroundColor: `${color}18`, color }}
              >
                <Icon className="h-2.5 w-2.5" />
              </span>
              <span className="text-[10px] text-zinc-300 font-medium">{label}</span>
            </div>
          ))}
        </div>

        {/* Boyut → Şiddet */}
        <p className="mb-1.5 text-[8px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
          NOKTA ÇAPI = ŞİDDET
        </p>
        <div className="space-y-1.5">
          {SEVERITY_LEGEND.map(({ size, label, color, pulse }) => (
            <div key={label} className="flex items-center gap-2">
              <div className="relative flex-shrink-0 flex items-center justify-center" style={{ width: 14, height: 14 }}>
                {pulse && (
                  <span
                    className="absolute inline-flex rounded-full opacity-60 animate-ping"
                    style={{ width: size, height: size, backgroundColor: color }}
                    aria-hidden="true"
                  />
                )}
                <span
                  className="relative inline-flex rounded-full"
                  style={{ width: size, height: size, backgroundColor: color }}
                  aria-hidden="true"
                />
              </div>
              <span className="text-[9px] text-zinc-400 font-mono">{label}</span>
            </div>
          ))}
        </div>

        <div className="my-2 h-px bg-white/[0.06]" aria-hidden="true" />

        {/* Halka açıklaması */}
        <div className="flex items-center gap-2">
          <IconRadar className="h-3.5 w-3.5 text-red-400 animate-spin" style={{ animationDuration: '4s' }} />
          <span className="text-[9px] text-zinc-400 font-mono">Dalga = Aktif Sinyal</span>
        </div>
      </div>
    </div>
  )
}
