'use client'

import { useMemo, type FC } from 'react'
import type { SatellitePosition } from '@/lib/api/satellite'
import type { WorldEvent } from '@/types/event'
import { calculateGeoDistance } from '@/lib/utils/geoDistance'
import { CATEGORY_COLORS } from '@/lib/utils/categoryColors'
import { IconSatellite, IconMapPin, IconTarget, IconSun, IconGlobe } from '@/lib/utils/icons'

interface SatelliteCardProps {
  satellite: SatellitePosition
  events?: WorldEvent[]
  onClose: () => void
  onFocusSatellite: () => void
  onSelectEvent?: (id: string) => void
}

/** ISS LEO görüş ufku yaklaşık yarıçapı (~2.200 km) */
const ISS_RADAR_RADIUS_KM = 2200

export const SatelliteCard: FC<SatelliteCardProps> = ({
  satellite,
  events = [],
  onClose,
  onFocusSatellite,
  onSelectEvent,
}) => {
  // Uydunun görüş alanı altındaki kriz olaylarını tespit et
  const nearbyEvents = useMemo(() => {
    if (!events.length) return []

    return events
      .map((e) => {
        const dist = calculateGeoDistance(satellite.lat, satellite.lng, e.lat, e.lng)
        return { event: e, distanceKm: dist.km }
      })
      .filter((item) => item.distanceKm <= ISS_RADAR_RADIUS_KM)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 3)
  }, [satellite.lat, satellite.lng, events])

  return (
    <div
      role="region"
      aria-label="Canlı Uydu Telemetri Kartı"
      className="fixed bottom-14 left-3 sm:left-4 z-35 w-84 max-w-[calc(100vw-2rem)] rounded-2xl border border-emerald-500/40 bg-zinc-950/95 p-4 shadow-[0_12px_40px_rgba(0,0,0,0.85)] backdrop-blur-xl"
    >
      {/* Üst Bar */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Canlı Yörünge Telemetrisi
          </h3>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          aria-label="Uydu kartını kapat"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Uydu Başlığı */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-sm font-black tracking-tight text-white flex items-center gap-1.5">
            <IconSatellite className="h-4 w-4 text-emerald-400" />
            <span>{satellite.name}</span>
          </div>
          <div className="text-[10px] text-zinc-400">NORAD ID: #{satellite.id} · LEO Yörüngesi</div>
        </div>
        <span
          className={`flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full border ${
            satellite.visibility === 'daylight'
              ? 'border-yellow-500/40 bg-yellow-500/10 text-yellow-300'
              : 'border-blue-500/40 bg-blue-500/10 text-blue-300'
          }`}
        >
          {satellite.visibility === 'daylight' ? (
            <>
              <IconSun className="h-3 w-3" />
              <span>Gün Işığı</span>
            </>
          ) : (
            <>
              <IconGlobe className="h-3 w-3" />
              <span>Dünya Gölgesi</span>
            </>
          )}
        </span>
      </div>

      {/* Telemetri Parametreleri */}
      <div className="grid grid-cols-2 gap-2 text-xs mb-3">
        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-2">
          <div className="text-[10px] text-zinc-400">Yörünge Hızı</div>
          <div className="font-mono font-bold text-emerald-300 text-sm">
            {satellite.velocityKmh.toLocaleString('tr-TR')} km/s
          </div>
          <div className="text-[9px] text-zinc-500 font-mono">
            ~{(satellite.velocityKmh / 3600).toFixed(2)} km/sn (Mach 22+)
          </div>
        </div>

        <div className="rounded-xl border border-white/5 bg-white/[0.03] p-2">
          <div className="text-[10px] text-zinc-400">İrtifa (Yükseklik)</div>
          <div className="font-mono font-bold text-cyan-300 text-sm">
            {satellite.altitudeKm} km
          </div>
          <div className="text-[9px] text-zinc-500 font-mono">Termosfer Katmanı</div>
        </div>
      </div>

      {/* Canlı Radar Kapsama & Yer Üstü Kriz Tespiti */}
      <div className="mb-3 rounded-xl border border-white/5 bg-white/[0.02] p-2.5">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Radar Kapsama Alanı
          </span>
          <span className="text-[9px] font-mono text-zinc-500">r ≈ 2.200 km</span>
        </div>

        {nearbyEvents.length === 0 ? (
          <div className="text-[10px] text-zinc-500 italic">
            Menzil dahilinde anlık kriz olayı tespit edilmedi.
          </div>
        ) : (
          <div className="space-y-1.5">
            {nearbyEvents.map(({ event, distanceKm }) => (
              <button
                key={event.id}
                onClick={() => onSelectEvent?.(event.id)}
                className="w-full text-left flex items-center justify-between rounded-lg bg-zinc-900/60 p-1.5 hover:bg-zinc-800/80 transition-colors border border-white/[0.04]"
                title="Olaya odaklan"
              >
                <div className="flex items-center gap-1.5 min-w-0 pr-1">
                  <span
                    className="h-1.5 w-1.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: CATEGORY_COLORS[event.category] }}
                  />
                  <span className="text-[11px] font-medium text-zinc-200 truncate">
                    {event.title}
                  </span>
                </div>
                <span className="text-[9px] font-mono text-emerald-400/90 flex-shrink-0 whitespace-nowrap">
                  {distanceKm} km
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Koordinat ve Canlı Odaklanma Butonu */}
      <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
        <div className="flex items-center gap-1 font-mono text-[11px] text-zinc-300">
          <IconMapPin className="h-3 w-3 text-cyan-400" />
          <span>{satellite.lat.toFixed(2)}°, {satellite.lng.toFixed(2)}°</span>
        </div>
        <button
          onClick={onFocusSatellite}
          className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-2.5 py-1 text-xs font-semibold text-emerald-300 transition-all hover:bg-emerald-600/30 hover:text-white"
        >
          <IconTarget className="h-3 w-3" />
          <span>Uydudan Bak</span>
        </button>
      </div>
    </div>
  )
}
