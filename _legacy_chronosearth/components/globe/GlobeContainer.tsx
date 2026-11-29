'use client'

import dynamic from 'next/dynamic'
import type { FC } from 'react'
import type { WorldEvent, GlobeArc, GlobeRing } from '@/types/event'
import type { FlightState } from '@/types/flight'
import type { SatellitePosition } from '@/lib/api/satellite'

const GlobeCore = dynamic(
  () => import('./GlobeCore').then((mod) => ({ default: mod.GlobeCore })),
  {
    ssr: false,
    loading: () => <GlobeLoadingSkeleton />,
  }
)

interface GlobeContainerProps {
  events: WorldEvent[]
  arcs?: GlobeArc[]
  rings?: GlobeRing[]
  selectedEventId: string | null
  onEventSelect: (id: string | null) => void
  showArcs?: boolean
  showRings?: boolean
  showBorders?: boolean
  showHeatmap?: boolean
  showInfrastructure?: boolean
  showFrontlines?: boolean
  ecoMode?: boolean
  autoRotate?: boolean
  showTerminator?: boolean
  showNightLights?: boolean
  focusTarget?: { lat: number; lng: number; altitude: number; id: string } | null
  satellite?: SatellitePosition | null
  showSatellite?: boolean
  onSatelliteSelect?: () => void
  onCameraChange?: (pov: { lat: number; lng: number; altitude: number }) => void
  flights?: FlightState[]
  showFlights?: boolean
}

export const GlobeContainer: FC<GlobeContainerProps> = (props) => {
  return <GlobeCore {...props} />
}

/** Küre yüklenirken gösterilen sinematik placeholder */
const GlobeLoadingSkeleton: FC = () => (
  <div
    className="globe-wrapper flex items-center justify-center bg-zinc-950"
    aria-busy="true"
    aria-label="3D küre yükleniyor"
  >
    {/* Arka plan animasyonlu halkalar */}
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="absolute rounded-full border border-blue-500/10 animate-ping"
          style={{
            width: `${i * 180}px`,
            height: `${i * 180}px`,
            animationDuration: `${1.5 + i * 0.6}s`,
            animationDelay: `${i * 0.3}s`,
          }}
          aria-hidden="true"
        />
      ))}
      <div className="absolute h-64 w-64 rounded-full bg-blue-950/20 blur-3xl" aria-hidden="true" />
    </div>

    {/* Merkez içerik */}
    <div className="relative flex flex-col items-center gap-4">
      {/* Globe icon */}
      <div className="relative flex h-16 w-16 items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-blue-500/20 animate-spin" style={{ animationDuration: '3s' }} />
        <div className="absolute inset-2 rounded-full border border-blue-400/20 animate-spin" style={{ animationDuration: '2s', animationDirection: 'reverse' }} />
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="h-7 w-7 text-blue-400/60"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
          <path d="M2 12h20" />
          <path d="M2 7h20M2 17h20" strokeOpacity="0.4" />
        </svg>
      </div>

      <div className="flex flex-col items-center gap-1 text-center">
        <p className="text-xs font-bold tracking-widest text-zinc-400 uppercase">
          3D Küresel Durum Odası
        </p>
        <p className="text-[10px] text-zinc-700 tracking-wide">
          WebGL motoru başlatılıyor…
        </p>
      </div>

      {/* Loading bar */}
      <div className="h-px w-32 bg-zinc-900 overflow-hidden rounded-full">
        <div
          className="h-full bg-blue-500/60 rounded-full"
          style={{
            width: '60%',
            animation: 'loading-bar 1.5s ease-in-out infinite',
          }}
          aria-hidden="true"
        />
      </div>
    </div>
  </div>
)
