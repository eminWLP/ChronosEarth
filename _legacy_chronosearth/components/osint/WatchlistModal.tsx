'use client'

import { useState, type FC } from 'react'
import {
  type WatchlistItem,
  loadWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  filterEventsByWatchlist,
} from '@/lib/utils/watchlist'
import { PRESET_COUNTRIES, type CountryFocus } from '@/lib/data/countries'
import type { WorldEvent } from '@/types/event'
import { IconEye, IconMapPin, IconSignal, IconTarget, IconAlert } from '@/lib/utils/icons'

interface WatchlistModalProps {
  isOpen: boolean
  onClose: () => void
  events: WorldEvent[]
  onSelectCountry?: (country: CountryFocus | null) => void
  onFocusCoordinates?: (lat: number, lng: number, title: string) => void
}

export const WatchlistModal: FC<WatchlistModalProps> = ({
  isOpen,
  onClose,
  events,
  onSelectCountry,
  onFocusCoordinates,
}) => {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() => loadWatchlist())
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>('')

  if (!isOpen) return null

  const watchedEvents = filterEventsByWatchlist(events, watchlist)

  const handleAddCountry = () => {
    if (!selectedCountryCode) return
    const country = PRESET_COUNTRIES.find((c) => c.code === selectedCountryCode)
    if (!country) return

    const updated = addToWatchlist({
      id: `wl-${country.code.toLowerCase()}`,
      name: country.name,
      type: 'country',
      countryCode: country.code,
      lat: country.lat,
      lng: country.lng,
    })
    setWatchlist(updated)
    setSelectedCountryCode('')
  }

  const handleRemove = (id: string) => {
    const updated = removeFromWatchlist(id)
    setWatchlist(updated)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div
        role="dialog"
        aria-label="Bölgesel İzleme ve Geofence Listesi"
        className="scale-in relative w-full max-w-lg rounded-2xl border border-white/10 bg-zinc-950/98 p-5 shadow-[0_25px_60px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
      >
        {/* Üst Bar */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 text-sm">
              <IconEye className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-white">Bölgesel İzleme Listesi (Watchlist)</h2>
              <p className="text-[10px] text-zinc-400">
                Kritik bölgelere yeni olay düştüğünde anında akustik &amp; görsel uyarı
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-white/10 hover:text-white transition-colors"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* İzleme Ekleme Girişi */}
        <div className="flex items-center gap-2 mb-4">
          <select
            value={selectedCountryCode}
            onChange={(e) => setSelectedCountryCode(e.target.value)}
            className="flex-1 rounded-xl border border-white/10 bg-zinc-900/90 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            <option value="">İzlenecek Ülke Seçin...</option>
            {PRESET_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} {c.name} ({c.code})
              </option>
            ))}
          </select>
          <button
            onClick={handleAddCountry}
            disabled={!selectedCountryCode}
            className="rounded-xl bg-amber-500/20 border border-amber-500/40 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            + Ekle
          </button>
        </div>

        {/* Aktif İzlenen Bölgeler Listesi */}
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1 mb-4">
          {watchlist.map((item) => {
            const count = events.filter((e) => {
              if (item.type === 'country') {
                const ec = e.country.toLowerCase()
                return ec.includes(item.name.toLowerCase())
              }
              return false
            }).length

            return (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] p-2.5 transition-all hover:border-white/10"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-zinc-400">
                    {item.type === 'country' ? <IconMapPin className="h-4 w-4" /> : <IconSignal className="h-4 w-4" />}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-zinc-200">{item.name}</div>
                    <div className="text-[10px] text-zinc-500 font-mono">
                      {item.type === 'geofence'
                        ? `Dairesel Alan: ${item.radiusKm} km yarıçap`
                        : `Ülke Kodu: ${item.countryCode || 'N/A'}`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 text-[10px] font-bold font-mono text-amber-300">
                    {count} aktif olay
                  </span>
                  {item.lat !== undefined && item.lng !== undefined && onFocusCoordinates && (
                    <button
                      onClick={() => {
                        onFocusCoordinates(item.lat!, item.lng!, item.name)
                        onClose()
                      }}
                      className="rounded-lg p-1 text-zinc-400 hover:text-white hover:bg-white/10"
                      title="Haritada Odaklan"
                    >
                      <IconTarget className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {item.countryCode && onSelectCountry && (
                    <button
                      onClick={() => {
                        const target = PRESET_COUNTRIES.find((c) => c.code === item.countryCode)
                        if (target) onSelectCountry(target)
                        onClose()
                      }}
                      className="rounded-lg p-1 text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10 text-xs font-bold"
                      title="Ülke Odaklı Modu Başlat"
                    >
                      İzole Et
                    </button>
                  )}
                  <button
                    onClick={() => handleRemove(item.id)}
                    className="rounded-lg p-1 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                    title="Listeden Kaldır"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Alt Bilgi Özeti */}
        <div className="flex items-center justify-between border-t border-white/5 pt-3 text-[11px] text-zinc-400">
          <span>
            Toplam İzlenen Bölge: <b className="text-white">{watchlist.length}</b>
          </span>
          <span className="flex items-center gap-1.5 text-amber-400 font-medium">
            <IconAlert className="h-3.5 w-3.5" />
            <span>{watchedEvents.length} eşleşen tehdit</span>
          </span>
        </div>
      </div>
    </div>
  )
}
