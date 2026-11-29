'use client'

import { useState, type FC } from 'react'
import type { FlightRadarReport, FlightState } from '@/types/flight'
import type { StrategicTheater } from '@/lib/api/opensky'
import { IconPlane, IconAlert, IconRadar } from '@/lib/utils/icons'

const THEATER_LABELS: Record<StrategicTheater, { label: string; region: string; color: string }> = {
  middle_east:    { label: 'Orta Doğu',      region: 'TR · SY · IR · SA · IL', color: '#f97316' },
  eastern_europe: { label: 'Doğu Avrupa',    region: 'UA · PL · RO · HU · MD', color: '#3b82f6' },
  taiwan_strait:  { label: 'Tayvan Boğazı',  region: 'TW · CN · JP · PH',       color: '#a855f7' },
}

function altitudeBar(alt: number): string {
  const pct = Math.min(100, Math.round((alt / 13000) * 100))
  return `${pct}%`
}

function headingArrow(deg: number): string {
  // 8-yönlü ok
  const dirs = ['↑ N', '↗ NE', '→ E', '↘ SE', '↓ S', '↙ SW', '← W', '↖ NW']
  return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8]
}

function verticalSymbol(rate: number): string {
  if (rate > 1) return '▲'
  if (rate < -1) return '▼'
  return '—'
}

interface FlightItemProps {
  flight: FlightState
  selected: boolean
  onClick: () => void
}

const FlightItem: FC<FlightItemProps> = ({ flight, selected, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full text-left border-l-2 pl-3 pr-2 py-2 transition-all rounded-sm ${
      flight.isEmergency
        ? 'border-red-500 bg-red-500/10 hover:bg-red-500/15'
        : selected
        ? 'border-sky-400 bg-sky-500/10'
        : 'border-transparent hover:border-white/20 hover:bg-white/5'
    }`}
    aria-pressed={selected}
  >
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 min-w-0">
        {flight.isEmergency && (
          <span className="flex-shrink-0 h-1.5 w-1.5 rounded-full bg-red-500 animate-ping" aria-hidden="true" />
        )}
        <span className={`font-mono text-[11px] font-bold truncate ${flight.isEmergency ? 'text-red-400' : 'text-sky-300'}`}>
          {flight.callsign}
        </span>
        <span className="text-[9px] text-zinc-500 font-mono truncate">{flight.country}</span>
      </div>
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {flight.isEmergency && (
          <span className="font-mono text-[9px] font-black text-red-400 bg-red-500/20 border border-red-500/40 rounded px-1">
            {flight.squawk}
          </span>
        )}
        <span className="font-mono text-[9px] text-zinc-400">{headingArrow(flight.heading)}</span>
      </div>
    </div>

    <div className="flex items-center gap-3 mt-1">
      {/* İrtifa Çubuğu */}
      <div className="flex items-center gap-1 flex-1 min-w-0">
        <span className="text-[9px] text-zinc-500 font-mono flex-shrink-0">FL</span>
        <div className="flex-1 h-0.5 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${flight.isEmergency ? 'bg-red-500' : 'bg-sky-500'}`}
            style={{ width: altitudeBar(flight.altitudeMeters) }}
          />
        </div>
        <span className="font-mono text-[9px] text-zinc-400 flex-shrink-0">
          {Math.round(flight.altitudeFeet / 100).toString().padStart(3, '0')}
        </span>
      </div>
      {/* Hız */}
      <span className="font-mono text-[9px] text-zinc-500 flex-shrink-0">{flight.velocityKnots} kts</span>
      {/* Dikey hız */}
      <span className={`font-mono text-[9px] flex-shrink-0 ${flight.verticalRateMs > 1 ? 'text-emerald-400' : flight.verticalRateMs < -1 ? 'text-red-400' : 'text-zinc-500'}`}>
        {verticalSymbol(flight.verticalRateMs)}
      </span>
    </div>
  </button>
)

interface FlightRadarPanelProps {
  report: FlightRadarReport
  theater: StrategicTheater
  onTheaterChange: (t: StrategicTheater) => void
  onFlightFocus: (lat: number, lng: number) => void
  onClose: () => void
  onRefresh?: () => void
  isValidating?: boolean
}

export const FlightRadarPanel: FC<FlightRadarPanelProps> = ({
  report,
  theater,
  onTheaterChange,
  onFlightFocus,
  onClose,
  onRefresh,
  isValidating = false,
}) => {
  const [selected, setSelected] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const filtered = report.flights.filter(
    (f) =>
      search === '' ||
      f.callsign.toLowerCase().includes(search.toLowerCase()) ||
      f.country.toLowerCase().includes(search.toLowerCase()) ||
      (f.squawk ?? '').includes(search)
  )

  // Acil durumdakileri üste al
  const sorted = [...filtered].sort((a, b) => {
    if (a.isEmergency && !b.isEmergency) return -1
    if (!a.isEmergency && b.isEmergency) return 1
    return b.altitudeMeters - a.altitudeMeters
  })

  const theaterId = theater as StrategicTheater

  return (
    <aside
      aria-label="Canlı ADS-B Uçuş Radarı Paneli"
      className="fixed inset-y-0 right-0 z-50 flex flex-col w-80 max-w-[calc(100vw-2rem)] border-l border-sky-500/30 bg-zinc-950/98 shadow-[0_0_60px_rgba(14,165,233,0.12)] backdrop-blur-xl"
    >
      {/* Başlık */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3 select-none flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sky-400" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <IconPlane className="h-3.5 w-3.5 text-sky-400" />
              <h2 className="text-xs font-black uppercase tracking-widest text-sky-400 font-mono">
                ADS-B UÇUŞ RADARI
              </h2>
            </div>
            <p className="text-[9px] text-zinc-500 font-mono leading-none mt-0.5">
              OpenSky Network · Anahtarsız · 60s TTL
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isValidating}
              className={`rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white transition-all ${isValidating ? 'animate-spin text-sky-400' : ''}`}
              title="Yenile"
              aria-label="Uçuş verilerini yenile"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                <path d="M21 2v6h-6" /><path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
                <path d="M3 22v-6h6" /><path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
              </svg>
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white transition-all"
            aria-label="Uçuş radarı panelini kapat"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Tiyatro Seçici */}
      <div className="flex gap-1 px-3 pt-2.5 pb-1.5 flex-shrink-0">
        {(Object.keys(THEATER_LABELS) as StrategicTheater[]).map((t) => {
          const info = THEATER_LABELS[t]
          return (
            <button
              key={t}
              onClick={() => onTheaterChange(t)}
              className={`flex-1 rounded-lg py-1.5 text-[9px] font-bold uppercase tracking-wider font-mono transition-all border ${
                theater === t
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                  : 'border-white/5 text-zinc-500 hover:text-zinc-300 hover:border-white/15'
              }`}
              title={info.region}
              aria-pressed={theater === t}
            >
              {info.label}
            </button>
          )
        })}
      </div>

      {/* Özet Metrikler */}
      <div className="flex gap-2 px-3 py-2 flex-shrink-0">
        <div className="flex-1 rounded-lg bg-sky-500/10 border border-sky-500/20 p-2 text-center">
          <div className="font-mono text-lg font-black text-sky-300 leading-none">{report.totalFlights}</div>
          <div className="text-[9px] text-zinc-500 font-mono mt-0.5">Aktif Uçuş</div>
        </div>
        <div className={`flex-1 rounded-lg p-2 text-center border ${
          report.emergencyFlights.length > 0
            ? 'bg-red-500/15 border-red-500/30'
            : 'bg-zinc-800/40 border-white/5'
        }`}>
          <div className={`font-mono text-lg font-black leading-none ${report.emergencyFlights.length > 0 ? 'text-red-400 animate-pulse' : 'text-zinc-400'}`}>
            {report.emergencyFlights.length}
          </div>
          <div className="text-[9px] text-zinc-500 font-mono mt-0.5">Acil Durum</div>
        </div>
        <div className="flex-1 rounded-lg bg-zinc-800/40 border border-white/5 p-2 text-center">
          <div className="font-mono text-lg font-black text-zinc-300 leading-none">
            {THEATER_LABELS[theaterId].label.slice(0, 4)}
          </div>
          <div className="text-[9px] text-zinc-500 font-mono mt-0.5">Tiyatro</div>
        </div>
      </div>

      {/* Acil Durum Uyarısı */}
      {report.emergencyFlights.length > 0 && (
        <div className="mx-3 mb-2 flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 flex-shrink-0">
          <IconAlert className="h-3.5 w-3.5 text-red-400 flex-shrink-0" />
          <div>
            <p className="text-[10px] font-black text-red-400 uppercase tracking-wider">Acil Squawk Tespit Edildi</p>
            <p className="text-[9px] text-red-300/70 font-mono">
              {report.emergencyFlights.map((f) => `${f.callsign} [${f.squawk}]`).join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Arama */}
      <div className="px-3 pb-2 flex-shrink-0">
        <div className="relative">
          <IconRadar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-zinc-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Callsign, ülke veya squawk…"
            className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] py-1.5 pl-7 pr-3 text-[11px] text-zinc-200 placeholder:text-zinc-600 outline-none focus:border-sky-500/50 focus:bg-sky-500/5 font-mono"
          />
        </div>
      </div>

      {/* Uçuş Listesi */}
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
        <div className="px-2 pb-4 space-y-0.5">
          {sorted.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-zinc-600">
              <IconPlane className="h-6 w-6" />
              <p className="text-[11px] font-mono">Uçuş verisi bulunamadı</p>
            </div>
          ) : (
            sorted.map((flight) => (
              <FlightItem
                key={flight.icao24}
                flight={flight}
                selected={selected === flight.icao24}
                onClick={() => {
                  setSelected(flight.icao24 === selected ? null : flight.icao24)
                  onFlightFocus(flight.lat, flight.lng)
                }}
              />
            ))
          )}
        </div>
      </div>

      {/* Kaynak Bilgisi */}
      <div className="border-t border-white/[0.05] px-4 py-2 flex items-center justify-between flex-shrink-0">
        <span className="text-[9px] text-zinc-600 font-mono">opensky-network.org · Ücretsiz ADS-B</span>
        <span className="text-[9px] text-zinc-600 font-mono">
          {new Date(report.generatedAt).toLocaleTimeString('tr-TR', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' })} UTC
        </span>
      </div>
    </aside>
  )
}
