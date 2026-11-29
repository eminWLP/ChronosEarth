'use client'

import { useState, type FC, type ReactNode } from 'react'
import type { WorldEvent } from '@/types/event'
import { Badge } from '@/components/ui/Badge'
import { formatRelativeTime, formatCoordinates, formatDateTime } from '@/lib/utils/formatters'
import { isItemWatched, addToWatchlist, removeFromWatchlist } from '@/lib/utils/watchlist'
import { IconAlert, IconMapPin, IconReport, IconEye, IconGraph } from '@/lib/utils/icons'

interface EventDetailDrawerProps {
  event: WorldEvent
  onClose: () => void
  onFocus?: (lat: number, lng: number) => void
  onStartCorrelation?: () => void
  onOpenGraph?: (entityId: string) => void
}

const SEVERITY_CONFIG: Record<
  1 | 2 | 3,
  { label: string; sublabel: string; color: string; bg: string; border: string; icon: ReactNode }
> = {
  1: {
    label: 'Rutin İstihbarat',
    sublabel: 'Düşük Öncelik',
    color: 'text-zinc-400',
    bg: 'bg-zinc-800/40',
    border: 'border-zinc-700/50',
    icon: <span className="text-[10px] font-mono">1</span>,
  },
  2: {
    label: 'Önemli Güvenlik Olayı',
    sublabel: 'Orta Öncelik',
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/[0.07]',
    border: 'border-yellow-500/30',
    icon: <IconAlert className="h-3 w-3 text-yellow-400" />,
  },
  3: {
    label: 'Kritik Kriz Seviyesi',
    sublabel: 'Yüksek Öncelik — Acil',
    color: 'text-red-400',
    bg: 'bg-red-500/[0.07]',
    border: 'border-red-500/40',
    icon: <IconAlert className="h-3 w-3 text-red-400" />,
  },
}

export const EventDetailDrawer: FC<EventDetailDrawerProps> = ({
  event,
  onClose,
  onFocus,
  onStartCorrelation,
  onOpenGraph,
}) => {
  const [copiedCoords, setCopiedCoords] = useState(false)
  const [copiedSitrep, setCopiedSitrep] = useState(false)
  const [watched, setWatched] = useState(() => isItemWatched(event.country))

  const severity = SEVERITY_CONFIG[event.severity]

  const handleCopyCoordinates = () => {
    const coordsStr = `${event.lat.toFixed(4)}, ${event.lng.toFixed(4)}`
    navigator.clipboard.writeText(coordsStr).then(() => {
      setCopiedCoords(true)
      setTimeout(() => setCopiedCoords(false), 2000)
    })
  }

  const handleCopySitrepLine = () => {
    const text = `[OSINT] ${event.title} | ${event.country} (${event.lat.toFixed(4)}, ${event.lng.toFixed(4)}) | Kaynak: ${event.source} | Zaman: ${event.timestamp}`
    navigator.clipboard.writeText(text).then(() => {
      setCopiedSitrep(true)
      setTimeout(() => setCopiedSitrep(false), 2000)
    })
  }

  const handleToggleWatchlist = () => {
    if (watched) {
      removeFromWatchlist(event.country)
      setWatched(false)
    } else {
      addToWatchlist({
        id: `wl-custom-${event.country.toLowerCase().replace(/\s+/g, '-')}`,
        name: event.country,
        type: 'country',
        lat: event.lat,
        lng: event.lng,
      })
      setWatched(true)
    }
  }

  return (
    <aside
      className="scale-in fixed bottom-14 left-3 sm:left-4 z-40 max-h-[75vh] w-[94vw] sm:w-[380px] max-w-[420px] flex flex-col rounded-2xl border border-white/10 bg-zinc-950/95 shadow-[0_25px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl text-zinc-200"
      role="complementary"
      aria-label="OSINT Olay Taktiksel İnceleme Kartı"
    >
      {/* Üst Başlık & Kapatma */}
      <div className="flex items-center justify-between border-b border-white/[0.08] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Badge category={event.category} size="sm" />
          <span className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase font-mono">
            INSPECTOR HUD
          </span>
        </div>
        <div className="flex items-center gap-1">
          {onFocus && (
            <button
              onClick={() => onFocus(event.lat, event.lng)}
              className="rounded-lg p-1 text-zinc-400 hover:text-cyan-400 hover:bg-white/10 transition-colors"
              title="Kamerayı Bu Koordinata Odakla"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
          )}
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-500 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Kapat"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Ana İçerik */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* Şiddet Rozeti */}
        <div className={`flex items-center justify-between rounded-xl border px-3 py-2 ${severity.bg} ${severity.border}`}>
          <div className="flex items-center gap-2">
            <span className="text-sm">{severity.icon}</span>
            <div>
              <div className={`text-[10px] font-black uppercase tracking-wider ${severity.color}`}>
                {severity.label}
              </div>
              <div className="text-[9px] text-zinc-500">{severity.sublabel}</div>
            </div>
          </div>
          <span className="text-[9px] font-mono text-zinc-400 bg-white/5 px-2 py-0.5 rounded">
            Seviye {event.severity}/3
          </span>
        </div>

        {/* Başlık ve Ülke */}
        <div>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium mb-1">
            <IconMapPin className="h-3 w-3 text-cyan-400" />
            <span className="font-bold text-zinc-200">{event.country}</span>
            <span className="text-zinc-600">·</span>
            <span className="text-zinc-500">{formatRelativeTime(event.timestamp)}</span>
          </div>
          <h3 className="text-xs font-bold leading-relaxed text-white">
            {event.title}
          </h3>
          {event.description && (
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
              {event.description}
            </p>
          )}
        </div>

        {/* Deprem Özel Parametreleri */}
        {event.category === 'disaster' && (event.magnitude || event.depthKm) && (
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-2 text-center">
            {event.magnitude && (
              <div>
                <div className="text-[9px] text-zinc-500">Büyüklük</div>
                <div className="text-xs font-bold text-amber-400 font-mono">M {event.magnitude}</div>
              </div>
            )}
            {event.depthKm && (
              <div>
                <div className="text-[9px] text-zinc-500">Derinlik</div>
                <div className="text-xs font-bold text-cyan-400 font-mono">{event.depthKm} km</div>
              </div>
            )}
          </div>
        )}

        {/* Koordinat & Kaynak Barı */}
        <div className="space-y-1.5 rounded-xl border border-white/5 bg-white/[0.02] p-2.5 text-[10px]">
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">Koordinat:</span>
            <button
              onClick={handleCopyCoordinates}
              className="flex items-center gap-1 font-mono text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              <span>{formatCoordinates(event.lat, event.lng)}</span>
              {copiedCoords ? (
                <span className="text-emerald-400 font-bold text-[10px]">KOPYALANDI</span>
              ) : (
                <IconReport className="h-3 w-3" />
              )}
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">Ağ Kaynağı:</span>
            <span className="font-mono text-zinc-300 font-semibold">{event.source}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">UTC Zamanı:</span>
            <span className="font-mono text-zinc-400">{formatDateTime(event.timestamp)}</span>
          </div>
        </div>

        {/* Hızlı Aksiyon Butonları */}
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {/* İzleme Listesi Toggle */}
          <button
            onClick={handleToggleWatchlist}
            className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[10px] font-bold transition-all ${
              watched
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/[0.06]'
            }`}
            title="Bu ülkeyi izleme listesine ekle/çıkar"
          >
            <IconEye className="h-3 w-3" />
            <span>{watched ? 'İzleniyor' : 'İzle'}</span>
          </button>

          {/* Rapor Satırını Kopyala */}
          <button
            onClick={handleCopySitrepLine}
            className="flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] py-1.5 text-[10px] font-bold text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-all"
            title="Olay özetini panoya kopyala"
          >
            <IconReport className="h-3 w-3" />
            <span>{copiedSitrep ? 'Kopyalandı' : 'Raporla'}</span>
          </button>

          {/* Kaynak Bağlantısı (Varsa) veya Korelasyon */}
          {event.sourceUrl ? (
            <a
              href={event.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 py-1.5 text-[10px] font-bold text-blue-300 hover:bg-blue-500/20 transition-all truncate"
            >
              <span>Haber</span>
              <span>↗</span>
            </a>
          ) : onStartCorrelation ? (
            <button
              onClick={onStartCorrelation}
              className="flex items-center justify-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 py-1.5 text-[10px] font-bold text-cyan-300 hover:bg-cyan-500/20 transition-all truncate"
            >
              <span>Korelasyon</span>
            </button>
          ) : (
            <div className="flex items-center justify-center rounded-lg border border-white/5 bg-white/[0.01] py-1.5 text-[9px] text-zinc-600 font-mono">
              Doğrulanmış
            </div>
          )}
        </div>

        {/* Palantir Çizge Analizi Butonu */}
        {onOpenGraph && (
          <button
            onClick={() => onOpenGraph(event.category === 'cyber' || event.source === 'CYBER' ? `cyber-${event.id}` : `incident-${event.id}`)}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-950/60 hover:bg-cyan-900/60 py-2 text-[11px] font-bold text-cyan-200 transition-all shadow-[0_0_12px_rgba(6,182,212,0.15)]"
            title="Bu olayın etki ağını ve ilişkilerini Palantir çizgesinde incele"
          >
            <IconGraph className="h-3.5 w-3.5 text-cyan-300" />
            <span>Palantir Çizgesinde İncele (Search Around)</span>
          </button>
        )}
      </div>
    </aside>
  )
}
