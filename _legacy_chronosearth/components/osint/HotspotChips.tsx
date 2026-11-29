'use client'

import type { FC } from 'react'
import { IconTarget } from '@/lib/utils/icons'

export interface Hotspot {
  id: string
  label: string
  shortLabel: string
  lat: number
  lng: number
  altitude: number
  severity: 1 | 2 | 3
}

export const HOTSPOTS: Hotspot[] = [
  {
    id: 'ukraine',
    label: 'Ukrayna & Doğu Avrupa',
    shortLabel: 'Ukrayna',
    lat: 48.5,
    lng: 35.0,
    altitude: 1.5,
    severity: 3,
  },
  {
    id: 'mideast',
    label: 'Orta Doğu & Levant',
    shortLabel: 'Orta Doğu',
    lat: 32.2,
    lng: 35.5,
    altitude: 1.4,
    severity: 3,
  },
  {
    id: 'redsea',
    label: 'Kızıldeniz & Babülmendep',
    shortLabel: 'Kızıldeniz',
    lat: 14.5,
    lng: 44.0,
    altitude: 1.6,
    severity: 2,
  },
  {
    id: 'taiwan',
    label: 'Tayvan Boğazı',
    shortLabel: 'Tayvan',
    lat: 24.0,
    lng: 121.0,
    altitude: 1.5,
    severity: 2,
  },
  {
    id: 'korea',
    label: 'Kore Yarımadası',
    shortLabel: 'Kore',
    lat: 38.0,
    lng: 127.5,
    altitude: 1.5,
    severity: 2,
  },
]

interface HotspotChipsProps {
  onSelectHotspot: (hotspot: Hotspot) => void
  activeHotspotId?: string | null
}

export const HotspotChips: FC<HotspotChipsProps> = ({
  onSelectHotspot,
  activeHotspotId,
}) => {
  return (
    <div
      role="region"
      aria-label="Sıcak Kriz Bölgelerine Hızlı Kamera Atlaması"
      className="fixed left-3 top-[90px] sm:top-[88px] z-25 flex flex-wrap items-center gap-1.5 max-w-[calc(100vw-5rem)] sm:max-w-sm pointer-events-auto"
    >
      {/* Etiket */}
      <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-zinc-950/80 px-2 py-1 text-[9px] font-bold text-zinc-600 uppercase tracking-wider backdrop-blur-md">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75 animate-ping" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500" />
        </span>
        <span className="hidden sm:inline">Odak Bölgeleri</span>
        <IconTarget className="sm:hidden h-3 w-3 text-red-400" />
      </div>

      {HOTSPOTS.map((spot) => {
        const isActive = activeHotspotId === spot.id
        return (
          <button
            key={spot.id}
            onClick={() => onSelectHotspot(spot)}
            title={`${spot.label} bölgesine odaklan`}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition-all duration-150 backdrop-blur-md ${
              isActive
                ? 'border-blue-500/50 bg-blue-600/25 text-white shadow-md shadow-blue-500/10'
                : 'border-white/[0.07] bg-zinc-950/70 text-zinc-400 hover:border-white/20 hover:bg-zinc-900/80 hover:text-zinc-200'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${
                spot.severity === 3 ? 'bg-red-400' : 'bg-yellow-400'
              }`}
              aria-hidden="true"
            />
            <span>{spot.shortLabel}</span>
          </button>
        )
      })}
    </div>
  )
}
