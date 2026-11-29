'use client'

import { useState, useMemo, useRef, useEffect, type FC } from 'react'
import { PRESET_COUNTRIES, type CountryFocus } from '@/lib/data/countries'
import type { WorldEvent } from '@/types/event'
import { IconGlobe, IconMapPin } from '@/lib/utils/icons'

interface CountryFocusSelectorProps {
  selectedCountry: CountryFocus | null
  onSelectCountry: (country: CountryFocus | null) => void
  events: WorldEvent[]
}

export const CountryFocusSelector: FC<CountryFocusSelectorProps> = ({
  selectedCountry,
  onSelectCountry,
  events,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)

  // Olay sayısını ülke bazında hesapla
  const countryEventCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    events.forEach((e) => {
      const c = e.country.toLowerCase()
      PRESET_COUNTRIES.forEach((pc) => {
        if (
          c.includes(pc.name.toLowerCase()) ||
          c.includes(pc.nameEn.toLowerCase()) ||
          pc.aliases.some((a) => c.includes(a.toLowerCase()))
        ) {
          counts[pc.code] = (counts[pc.code] || 0) + 1
        }
      })
    })
    return counts
  }, [events])

  // Arama filtresi
  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return PRESET_COUNTRIES
    return PRESET_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.aliases.some((a) => a.toLowerCase().includes(q))
    )
  }, [searchQuery])

  // Dışarı tıklayınca kapat
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  return (
    <div className="relative" ref={menuRef}>
      {/* Ana Görünüm Buton Grubu */}
      <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] p-0.5 backdrop-blur-md">
        {/* Küresel Mod Butonu */}
        <button
          onClick={() => {
            onSelectCountry(null)
            setIsOpen(false)
          }}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
            selectedCountry === null
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-zinc-400 hover:text-white'
          }`}
          title="Tüm Dünya (Küresel Görünüm)"
        >
          <IconGlobe className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Küresel</span>
        </button>

        {/* Ülke Odaklı Mod Butonu */}
        <button
          onClick={() => setIsOpen((prev) => !prev)}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
            selectedCountry !== null
              ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-400/50'
              : 'text-zinc-400 hover:text-white'
          }`}
          title="Ülke Odaklı İzolasyon Modu"
        >
          {selectedCountry ? (
            <span className="font-mono text-[10px] font-bold text-emerald-300 bg-emerald-950/80 px-1 rounded">
              {selectedCountry.code}
            </span>
          ) : (
            <IconMapPin className="h-3.5 w-3.5" />
          )}
          <span className="max-w-[100px] truncate">
            {selectedCountry ? selectedCountry.name : 'Ülke Seç'}
          </span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </div>

      {/* Açılır Ülke Seçim Menüsü */}
      {isOpen && (
        <div className="scale-in absolute left-0 sm:left-auto sm:right-0 top-full mt-2 z-50 w-72 rounded-2xl border border-white/10 bg-zinc-950/98 p-3 shadow-[0_20px_50px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
              <IconMapPin className="h-3.5 w-3.5 text-cyan-400" />
              <span>Ülke Odaklı Görünüm</span>
            </span>
            {selectedCountry && (
              <button
                onClick={() => {
                  onSelectCountry(null)
                  setIsOpen(false)
                }}
                className="text-[10px] text-blue-400 hover:underline"
              >
                Sıfırla
              </button>
            )}
          </div>

          {/* Arama Input */}
          <div className="relative mb-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ülke adı veya kodu..."
              autoFocus
              className="w-full rounded-lg border border-white/10 bg-white/[0.04] py-1.5 pl-7 pr-3 text-xs text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-none"
            />
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="absolute left-2 top-2 h-3.5 w-3.5 text-zinc-500"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </div>

          {/* Hızlı Çipler (Türkiye, Ukrayna, İsrail vb.) */}
          <div className="flex flex-wrap gap-1 mb-2 pb-2 border-b border-white/5">
            {['TR', 'UA', 'IL', 'IR', 'RU', 'US'].map((code) => {
              const country = PRESET_COUNTRIES.find((c) => c.code === code)
              if (!country) return null
              const isSelected = selectedCountry?.code === code
              return (
                <button
                  key={code}
                  onClick={() => {
                    onSelectCountry(country)
                    setIsOpen(false)
                  }}
                  className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium transition-all ${
                    isSelected
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  <span className="font-mono text-[9px] font-bold text-emerald-400">{country.code}</span>
                  <span>{country.name}</span>
                </button>
              )
            })}
          </div>

          {/* Ülke Listesi */}
          <div className="max-h-56 overflow-y-auto space-y-0.5 pr-1">
            {filteredCountries.map((c) => {
              const isSelected = selectedCountry?.code === c.code
              const count = countryEventCounts[c.code] || 0
              return (
                <button
                  key={c.code}
                  onClick={() => {
                    onSelectCountry(c)
                    setIsOpen(false)
                  }}
                  className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-left transition-all ${
                    isSelected
                      ? 'bg-emerald-600/20 text-emerald-300 font-bold border border-emerald-500/30'
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-zinc-400 px-1 py-0.5 rounded bg-white/5">{c.code}</span>
                    <span>{c.name}</span>
                  </div>
                  {count > 0 && (
                    <span className="rounded-full bg-blue-500/20 px-1.5 py-0.2 text-[9px] font-bold font-mono text-blue-400">
                      {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
