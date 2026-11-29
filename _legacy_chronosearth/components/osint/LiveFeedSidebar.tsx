'use client'

import { useState, useMemo, useEffect, useRef, type FC } from 'react'
import type { WorldEvent, EventCategory } from '@/types/event'
import { CATEGORY_LABELS } from '@/types/event'
import { CATEGORY_COLORS } from '@/lib/utils/categoryColors'
import type { CountryFocus } from '@/lib/data/countries'
import {
  getCategoryIcon,
  IconClock,
  IconMapPin,
  IconRadar,
  IconShield,
  IconFire,
  IconDisaster,
  IconSignal,
} from '@/lib/utils/icons'

interface LiveFeedSidebarProps {
  events: WorldEvent[]
  selectedEventId: string | null
  onSelectEvent: (id: string) => void
  activeCategory: EventCategory | 'all'
  onSelectCategory: (cat: EventCategory | 'all') => void
  minSeverity?: number
  onSelectMinSeverity?: (sev: number) => void
  isOpen: boolean
  onToggle: () => void
  selectedCountry?: CountryFocus | null
  onClearCountry?: () => void
}

/** Olayın yaşına göre renk kodlu tazelik rozeti döndürür */
function getFreshnessBadge(timestamp: string): {
  label: string
  colorClass: string
  dotClass: string
  isNew: boolean
} {
  const ageMs = Date.now() - new Date(timestamp).getTime()
  const ageMin = ageMs / 60_000
  const ageHours = ageMin / 60

  if (ageMin < 15)
    return { label: 'Az önce', colorClass: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30', dotClass: 'bg-emerald-400 animate-pulse', isNew: true }
  if (ageMin < 60)
    return { label: `${Math.floor(ageMin)}dk önce`, colorClass: 'text-blue-300 bg-blue-500/10 border-blue-500/25', dotClass: 'bg-blue-400', isNew: true }
  if (ageHours < 6)
    return { label: `${Math.floor(ageHours)}sa önce`, colorClass: 'text-zinc-300 bg-white/[0.04] border-white/8', dotClass: 'bg-zinc-400', isNew: false }
  if (ageHours < 24)
    return { label: `${Math.floor(ageHours)}sa önce`, colorClass: 'text-zinc-500 bg-transparent border-transparent', dotClass: 'bg-zinc-600', isNew: false }
  return { label: `${Math.floor(ageHours / 24)}g önce`, colorClass: 'text-zinc-600 bg-transparent border-transparent', dotClass: 'bg-zinc-700', isNew: false }
}

type RegionFilter = 'all' | 'europe' | 'mideast' | 'asia' | 'africa' | 'americas'

const REGIONS: Array<{ id: RegionFilter; label: string }> = [
  { id: 'all', label: 'Tümü' },
  { id: 'mideast', label: 'Orta Doğu' },
  { id: 'europe', label: 'Avrupa' },
  { id: 'asia', label: 'Asya-Pasifik' },
  { id: 'africa', label: 'Afrika' },
  { id: 'americas', label: 'Amerika' },
]

function matchesRegion(e: WorldEvent, reg: RegionFilter): boolean {
  if (reg === 'all') return true
  const c = e.country.toLowerCase()
  const lat = e.lat
  const lng = e.lng

  if (reg === 'europe') {
    return (
      (lat >= 35 && lat <= 72 && lng >= -15 && lng <= 45) ||
      ['ukrayna', 'rusya', 'türkiye', 'polonya', 'almanya', 'fransa', 'ingiltere', 'yunanistan', 'romanya'].some(
        (k) => c.includes(k)
      )
    )
  }
  if (reg === 'mideast') {
    return (
      (lat >= 12 && lat <= 42 && lng >= 32 && lng <= 65) ||
      ['israil', 'filistin', 'gazze', 'lübnan', 'suriye', 'iran', 'irak', 'yemen', 'suudi arabistan', 'ürdün', 'kızıldeniz'].some(
        (k) => c.includes(k)
      )
    )
  }
  if (reg === 'asia') {
    return (
      (lat >= -12 && lat <= 55 && lng >= 65 && lng <= 150) ||
      ['çin', 'tayvan', 'japonya', 'kore', 'hindistan', 'pakistan', 'filipinler', 'myanmar'].some(
        (k) => c.includes(k)
      )
    )
  }
  if (reg === 'africa') {
    return (
      (lat >= -35 && lat <= 37 && lng >= -20 && lng <= 52 && !['türkiye', 'yunanistan', 'italya', 'ispanya'].some((k) => c.includes(k))) ||
      ['sudan', 'somali', 'mısır', 'libya', 'nijerya', 'kongo', 'etiyopya'].some((k) => c.includes(k))
    )
  }
  if (reg === 'americas') {
    return (
      lng < -30 ||
      ['abd', 'amerika', 'kanada', 'meksika', 'brezilya', 'venezuela', 'kolombiya'].some((k) =>
        c.includes(k)
      )
    )
  }
  return true
}

export const LiveFeedSidebar: FC<LiveFeedSidebarProps> = ({
  events,
  selectedEventId,
  onSelectEvent,
  activeCategory,
  onSelectCategory,
  minSeverity = 1,
  onSelectMinSeverity,
  isOpen,
  onToggle,
  selectedCountry,
  onClearCountry,
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeRegion, setActiveRegion] = useState<RegionFilter>('all')
  const selectedItemRef = useRef<HTMLButtonElement>(null)

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      const matchCat = activeCategory === 'all' || e.category === activeCategory
      const matchSeverity = e.severity >= minSeverity
      const matchRegion = matchesRegion(e, activeRegion)
      const matchSearch =
        !searchQuery.trim() ||
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.country.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.source.toLowerCase().includes(searchQuery.toLowerCase())
      return matchCat && matchSeverity && matchRegion && matchSearch
    })
  }, [events, activeCategory, minSeverity, activeRegion, searchQuery])

  // Çift yönlü senkronizasyon: Kürede tıklanan olayı listede otomatik olarak odakla
  useEffect(() => {
    if (selectedEventId && isOpen && selectedItemRef.current) {
      selectedItemRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, [selectedEventId, isOpen])

  return (
    <>
      {/* Sağ Açma/Kapama Tetikleyici Butonu */}
      <button
        onClick={onToggle}
        className="fixed right-3 sm:right-4 top-[52px] z-30 flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-950/90 px-3 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition-all hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        aria-label={isOpen ? 'İstihbarat akışını gizle' : 'İstihbarat akışını göster'}
        aria-expanded={isOpen}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-3.5 w-3.5 text-blue-400"
          aria-hidden="true"
        >
          <path d="M4 6h16M4 12h16M4 18h10" />
        </svg>
        <span className="hidden sm:inline text-zinc-300">Canlı Akış</span>
        <span className="rounded-full bg-blue-500/20 px-1.5 py-0.5 text-[9px] font-bold text-blue-400 tabular-nums">
          {filteredEvents.length}
        </span>
      </button>

      {/* Mobil Backdrop */}
      {isOpen && (
        <div
          onClick={onToggle}
          className="fixed inset-0 z-35 bg-black/70 backdrop-blur-sm sm:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sağ Taraf Kenar Çubuğu (Live Feed) */}
      <aside
        className={`fixed right-0 top-0 z-40 flex h-full w-full sm:w-[380px] max-w-[100vw] flex-col border-l border-white/[0.08] bg-zinc-950/98 shadow-2xl backdrop-blur-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="complementary"
        aria-label="Canlı İstihbarat Akışı"
      >
        {/* Üst Başlık */}
        <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="pulse-dot h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
            <h2 className="text-[11px] font-bold uppercase tracking-widest text-zinc-200">
              Canlı İstihbarat Akışı
            </h2>
          </div>
          <button
            onClick={onToggle}
            className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/8 hover:text-white"
            aria-label="Paneli Kapat"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Ülke İzolasyon Bildirim Barı (Varsa) */}
        {selectedCountry && (
          <div className="flex items-center justify-between bg-emerald-500/10 border-b border-emerald-500/20 px-3.5 py-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-emerald-300 text-[11px]">
              <span>{selectedCountry.flag}</span>
              <span>{selectedCountry.name} İzolasyonu Aktif</span>
            </div>
            {onClearCountry && (
              <button
                onClick={onClearCountry}
                className="text-[10px] text-zinc-400 hover:text-white underline"
              >
                Tüm Dünya
              </button>
            )}
          </div>
        )}

        {/* Arama Kutusu */}
        <div className="border-b border-white/[0.05] p-3">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Olay, şehir veya kaynak ara..."
              className="w-full rounded-xl border border-white/8 bg-white/[0.03] py-2 pl-8 pr-7 text-xs text-white placeholder-zinc-500 transition-all focus:border-blue-500/60 focus:bg-white/[0.06] focus:outline-none focus:ring-1 focus:ring-blue-500/40"
            />
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 rounded-full p-0.5 text-zinc-500 hover:text-white transition-colors"
                aria-label="Aramayı temizle"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Bölgesel Süzgeç Butonları */}
        {!selectedCountry && (
          <div className="border-b border-white/[0.05] px-3 py-2">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
              {REGIONS.map((reg) => (
                <button
                  key={reg.id}
                  onClick={() => setActiveRegion(reg.id)}
                  className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap transition-all ${
                    activeRegion === reg.id
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white/[0.03] text-zinc-400 hover:bg-white/[0.08] hover:text-white'
                  }`}
                >
                  {reg.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Kategori Filtresi & Şiddet Düzeyi */}
        <div className="border-b border-white/[0.05] p-3 space-y-2">
          {/* Şiddet Filtresi */}
          {onSelectMinSeverity && (
            <div className="flex items-center justify-between text-[10px] pb-1">
              <span className="text-zinc-500 font-mono uppercase">Şiddet Eşiği:</span>
              <div className="flex items-center gap-1">
                {[
                  { level: 1, label: 'Tümü' },
                  { level: 2, label: 'Önemli+' },
                  { level: 3, label: 'Kritik' },
                ].map((s) => (
                  <button
                    key={s.level}
                    onClick={() => onSelectMinSeverity(s.level)}
                    className={`rounded px-1.5 py-0.5 text-[9px] font-bold font-mono transition-all ${
                      minSeverity === s.level
                        ? s.level === 3
                          ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                          : s.level === 2
                          ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40'
                          : 'bg-blue-500/20 text-blue-400 border border-blue-500/40'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Kategori Çipleri */}
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => onSelectCategory('all')}
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-all ${
                activeCategory === 'all'
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-300'
              }`}
            >
              Tümü
            </button>
            {(Object.keys(CATEGORY_LABELS) as EventCategory[]).map((cat) => {
              const isActive = activeCategory === cat
              const color = CATEGORY_COLORS[cat]
              return (
                <button
                  key={cat}
                  onClick={() => onSelectCategory(cat)}
                  style={{
                    backgroundColor: isActive ? `${color}25` : undefined,
                    color: isActive ? color : undefined,
                    borderColor: isActive ? `${color}60` : undefined,
                  }}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-all border ${
                    isActive ? '' : 'border-transparent text-zinc-500 hover:bg-white/5 hover:text-zinc-300'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              )
            })}
          </div>
        </div>

        {/* Olay Kartları Listesi — Liveuamap Stili */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {filteredEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center text-zinc-500 text-xs">
              <IconRadar className="h-8 w-8 mb-2 text-zinc-600 animate-spin" style={{ animationDuration: '6s' }} />
              <span className="font-medium text-zinc-400">Filtreye uygun istihbarat bulunamadı</span>
              <span className="text-[10px] text-zinc-600 mt-1">Farklı bir kategori veya bölge seçebilirsiniz</span>
            </div>
          ) : (
            filteredEvents.map((evt) => {
              const isSelected = evt.id === selectedEventId
              const color = CATEGORY_COLORS[evt.category]
              const freshness = getFreshnessBadge(evt.timestamp)
              const isCritical = evt.severity === 3

              return (
                <button
                  key={evt.id}
                  ref={isSelected ? selectedItemRef : null}
                  onClick={() => onSelectEvent(evt.id)}
                  className={`w-full text-left rounded-xl transition-all duration-150 border overflow-hidden ${
                    isSelected
                      ? 'border-blue-500/70 bg-blue-500/[0.12] shadow-lg shadow-blue-500/10 ring-1 ring-blue-500/40'
                      : isCritical
                      ? 'border-red-500/30 bg-red-950/[0.18] hover:border-red-500/50 hover:bg-red-950/25'
                      : 'border-white/[0.06] bg-zinc-900/40 hover:border-white/15 hover:bg-zinc-800/40'
                  }`}
                >
                  <div className="flex">
                    {/* Liveuamap sol renk bantı */}
                    <div
                      className="w-1.5 flex-shrink-0"
                      style={{
                        backgroundColor: isCritical ? '#ef4444' : color,
                        opacity: isCritical ? 1 : 0.85,
                      }}
                      aria-hidden="true"
                    />

                    <div className="flex-1 p-2.5 sm:p-3">
                      {/* Üst Satır: Kategori İkonu + İsim + Zaman Tazeliği */}
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="flex items-center justify-center h-5 w-5 rounded-md flex-shrink-0"
                            style={{
                              backgroundColor: `${isCritical ? '#ef4444' : color}20`,
                              color: isCritical ? '#ef4444' : color,
                            }}
                          >
                            {getCategoryIcon(evt.category, 'h-3.5 w-3.5')}
                          </span>
                          <span
                            className="text-[10px] font-bold uppercase tracking-wider font-mono"
                            style={{ color: isCritical ? '#ef4444' : color }}
                          >
                            {CATEGORY_LABELS[evt.category]}
                          </span>
                          {isCritical && (
                            <span className="rounded bg-red-500/20 px-1.5 py-0.2 text-[8px] font-black text-red-400 border border-red-500/40 uppercase tracking-widest animate-pulse">
                              KRİTİK
                            </span>
                          )}
                        </div>

                        {/* Zaman Tazelik Rozeti (Liveuamap stili saat ikonu ile) */}
                        <span
                          className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-semibold border tabular-nums whitespace-nowrap ${freshness.colorClass}`}
                        >
                          <IconClock className="h-3 w-3 opacity-75" />
                          <span>{freshness.label}</span>
                        </span>
                      </div>

                      {/* Başlık — Net, okunaklı, haber tarzı */}
                      <h3
                        className={`font-semibold leading-snug line-clamp-2 mb-2 ${
                          isCritical ? 'text-[12px] text-white font-bold' : 'text-[11px] text-zinc-200'
                        }`}
                      >
                        {evt.title}
                      </h3>

                      {/* Alt Meta Bilgisi: Konum + Doğrulanmış Kaynak Rozeti */}
                      <div className="flex items-center justify-between text-[9px] text-zinc-500 border-t border-white/[0.04] pt-1.5 mt-1 font-mono">
                        <span className="flex items-center gap-1 font-medium text-zinc-400">
                          <IconMapPin className="h-3 w-3 text-zinc-500" />
                          <span>{evt.country}</span>
                        </span>

                        {evt.source === 'CYBER' ? (
                          <span className="flex items-center gap-1 rounded px-1.5 py-0.5 font-bold text-red-400 bg-red-500/15 border border-red-500/30">
                            <IconShield className="h-3 w-3" />
                            <span>BOTNET C2</span>
                          </span>
                        ) : evt.source === 'FIRMS' ? (
                          <span className="flex items-center gap-1 rounded px-1.5 py-0.5 font-bold text-orange-400 bg-orange-500/15 border border-orange-500/30">
                            <IconFire className="h-3 w-3" />
                            <span>NASA TERMAL</span>
                          </span>
                        ) : evt.source === 'NASA_EONET' ? (
                          <span className="flex items-center gap-1 rounded px-1.5 py-0.5 font-bold text-amber-400 bg-amber-500/15 border border-amber-500/30">
                            <IconSignal className="h-3 w-3" />
                            <span>NASA EONET</span>
                          </span>
                        ) : evt.source === 'USGS' ? (
                          <span className="flex items-center gap-1 rounded px-1.5 py-0.5 font-bold text-amber-400 bg-amber-500/15 border border-amber-500/30">
                            <IconDisaster className="h-3 w-3" />
                            <span>USGS SİSMİK</span>
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 rounded bg-white/[0.04] px-1.5 py-0.5 text-zinc-400 border border-white/5">
                            <IconSignal className="h-3 w-3 opacity-60" />
                            <span>{evt.source}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </aside>
    </>
  )
}
