'use client'

import type { FC } from 'react'

interface TacticalReticleProps {
  show?: boolean
  defconMode?: boolean
  cameraPov?: { lat: number; lng: number; altitude: number } | null
}

export const TacticalReticle: FC<TacticalReticleProps> = ({
  show = true,
  defconMode = false,
  cameraPov = null,
}) => {
  if (!show) return null

  const borderColor = defconMode ? 'border-red-500/40 text-red-400' : 'border-blue-500/25 text-blue-400/80'

  const latStr = cameraPov
    ? `${Math.abs(cameraPov.lat).toFixed(1)}° ${cameraPov.lat >= 0 ? 'K' : 'G'}`
    : '25.0° K'
  const lngStr = cameraPov
    ? `${Math.abs(cameraPov.lng).toFixed(1)}° ${cameraPov.lng >= 0 ? 'D' : 'B'}`
    : '20.0° D'
  const altStr = cameraPov ? `${cameraPov.altitude.toFixed(2)}x` : '2.20x'

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center select-none"
      aria-hidden="true"
    >
      <div className="relative flex h-32 w-32 items-center justify-center">
        {/* 4 Köşe Nişangahı */}
        <div className={`absolute left-0 top-0 h-3.5 w-3.5 border-l-2 border-t-2 ${borderColor}`} />
        <div className={`absolute right-0 top-0 h-3.5 w-3.5 border-r-2 border-t-2 ${borderColor}`} />
        <div className={`absolute left-0 bottom-0 h-3.5 w-3.5 border-l-2 border-b-2 ${borderColor}`} />
        <div className={`absolute right-0 bottom-0 h-3.5 w-3.5 border-r-2 border-b-2 ${borderColor}`} />

        {/* Merkez Hedefleme Artısı */}
        <div className={`h-1.5 w-1.5 rounded-full ${defconMode ? 'bg-red-500/70' : 'bg-blue-400/50'}`} />
        <div className={`absolute h-px w-8 ${defconMode ? 'bg-red-500/25' : 'bg-blue-400/20'}`} />
        <div className={`absolute w-px h-8 ${defconMode ? 'bg-red-500/25' : 'bg-blue-400/20'}`} />

        {/* Canlı Telemetri Koordinat HUD Okuması */}
        <div className="absolute -bottom-8 flex flex-col items-center gap-0.5 font-mono text-[8px] tracking-widest uppercase opacity-75">
          <div className="flex items-center gap-2 text-zinc-400">
            <span>{latStr}</span>
            <span className="text-zinc-600">|</span>
            <span>{lngStr}</span>
            <span className="text-zinc-600">|</span>
            <span className={defconMode ? 'text-red-400' : 'text-cyan-400'}>{altStr}</span>
          </div>
          <div className={defconMode ? 'text-red-400 font-bold' : 'text-zinc-500'}>
            GEO-TARGET LOCK
          </div>
        </div>
      </div>
    </div>
  )
}
