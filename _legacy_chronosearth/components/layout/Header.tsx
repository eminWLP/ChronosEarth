'use client'

import type { FC } from 'react'
import type { WorldEvent } from '@/types/event'
import { ThreatIndexWidget } from '@/components/osint/ThreatIndexWidget'
import { CountryFocusSelector } from '@/components/osint/CountryFocusSelector'
import type { CountryFocus } from '@/lib/data/countries'
import { IconEye, IconAnchor, IconGraph, IconReport } from '@/lib/utils/icons'

interface HeaderProps {
  events?: WorldEvent[]
  defconMode?: boolean
  selectedCountry?: CountryFocus | null
  onSelectCountry?: (country: CountryFocus | null) => void
  onOpenSearch?: () => void
  onOpenChokepoints?: () => void
  onOpenWatchlist?: () => void
  onOpenGraph?: () => void
  watchedAlertCount?: number
  onExportSITREP?: () => void
}

export const Header: FC<HeaderProps> = ({
  events = [],
  defconMode = false,
  selectedCountry = null,
  onSelectCountry,
  onOpenSearch,
  onOpenChokepoints,
  onOpenWatchlist,
  onOpenGraph,
  watchedAlertCount = 0,
  onExportSITREP,
}) => {
  return (
    <header
      role="banner"
      className="fixed left-0 right-0 top-0 z-30 flex items-center justify-between border-b border-white/[0.07] bg-zinc-950/85 px-3 sm:px-4 py-2 backdrop-blur-xl select-none"
    >
      {/* Sol: Logo ve İsim */}
      <div className="flex items-center gap-2.5">
        <div
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600/15 ring-1 ring-blue-500/30"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="h-3.5 w-3.5 text-blue-400"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
            <path d="M2 12h20" />
          </svg>
        </div>

        <div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <h1 className="text-sm font-bold tracking-tight text-white">
              Chronos<span className="text-blue-400">Earth</span>
            </h1>
            <span className="hidden rounded bg-blue-500/10 px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-blue-400 border border-blue-500/20 md:inline uppercase">
              PRO OSINT
            </span>
          </div>
          <p className="hidden text-[10px] text-zinc-500 xl:block leading-none mt-0.5">
            3D Canlı Jeopolitik &amp; Doğal Afet Durum Odası
          </p>
        </div>
      </div>

      {/* Orta: Görünüm Modu Değiştirici (Küresel / Ülke Odaklı) + Hızlı Arama & Komuta */}
      <div className="flex items-center gap-2">
        {/* Modül 1: Çift Görünüm Modu Seçici */}
        {onSelectCountry && (
          <CountryFocusSelector
            selectedCountry={selectedCountry}
            onSelectCountry={onSelectCountry}
            events={events}
          />
        )}

        {/* Hızlı Arama & Komuta Paleti Butonu */}
        {onOpenSearch && (
          <button
            onClick={onOpenSearch}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 sm:px-3 py-1 text-xs text-zinc-400 hover:border-white/20 hover:bg-white/[0.06] hover:text-zinc-200 transition-all shadow-sm"
            title="Arama ve Komuta Paletini Aç (Ctrl+K)"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 text-zinc-400">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <span className="hidden lg:inline text-[11px]">Ara veya komut…</span>
            <kbd className="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.2 font-mono text-[9px] text-zinc-400">
              Ctrl K
            </kbd>
          </button>
        )}

        {/* İzleme Listesi Butonu (Watchlist) */}
        {onOpenWatchlist && (
          <button
            onClick={onOpenWatchlist}
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-all ${
              watchedAlertCount > 0
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 animate-pulse'
                : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]'
            }`}
            title="Bölgesel İzleme Listesi & Geofence"
          >
            <IconEye className="h-3.5 w-3.5 text-zinc-300" />
            <span className="hidden sm:inline text-[11px]">İzleme</span>
            {watchedAlertCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1 text-[9px] font-black text-black tabular-nums">
                {watchedAlertCount}
              </span>
            )}
          </button>
        )}

        {/* Stratejik Boğazlar Hızlı Butonu */}
        {onOpenChokepoints && (
          <button
            onClick={onOpenChokepoints}
            className="hidden xl:flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-all"
            title="Stratejik Deniz Boğazları Monitörü (M)"
          >
            <IconAnchor className="h-3.5 w-3.5 text-cyan-300" />
            <span className="text-[11px]">Boğazlar</span>
          </button>
        )}

        {/* Palantir Çizge / Ontoloji Hızlı Butonu */}
        {onOpenGraph && (
          <button
            onClick={onOpenGraph}
            className="hidden xl:flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-950/60 px-2.5 py-1 text-xs font-semibold text-cyan-200 hover:bg-cyan-900/60 hover:text-white transition-all shadow-[0_0_12px_rgba(6,182,212,0.15)]"
            title="Palantir Derecesi Çizge ve Ontoloji Analizcisi (G)"
          >
            <IconGraph className="h-3.5 w-3.5 text-cyan-300" />
            <span className="text-[11px]">Çizge (Graph)</span>
          </button>
        )}

        {/* SITREP Raporu İndir Butonu */}
        {onExportSITREP && (
          <button
            onClick={onExportSITREP}
            className="hidden 2xl:flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-semibold text-zinc-300 hover:bg-white/[0.08] hover:text-white transition-all"
            title="Markdown İstihbarat Raporu İndir (.md)"
          >
            <IconReport className="h-3.5 w-3.5 text-zinc-300" />
            <span className="text-[11px]">SITREP .md</span>
          </button>
        )}
      </div>

      {/* Sağ: Tehdit Endeksi + Kısayollar + Canlı Durum */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Küresel Tehdit Endeksi */}
        <ThreatIndexWidget events={events} defconMode={defconMode} />

        {/* Kısayol İpuçları */}
        <div className="hidden items-center gap-1.5 2xl:flex">
          {[
            { key: 'Ctrl+K', label: 'Komuta' },
            { key: 'G', label: 'Çizge' },
            { key: 'A', label: 'Uçuş' },
            { key: 'Y', label: 'Termal' },
            { key: 'K', label: 'Uzay' },
            { key: 'C', label: 'Siber' },
            { key: 'F', label: 'Cephe' },
            { key: 'M', label: 'Boğaz' },
            { key: 'D', label: 'DEFCON' },
            { key: 'E', label: 'Eco' },
            { key: 'V', label: 'Ses' },
          ].map(({ key, label }) => (
            <span key={key} className="flex items-center gap-1 text-[10px]">
              <kbd className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-zinc-400">
                {key}
              </kbd>
              <span className="text-zinc-600">{label}</span>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-green-500/25 bg-green-500/[0.08] px-2.5 py-1 text-[10px] font-bold text-green-400 tracking-wide">
          <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-green-500" aria-hidden="true" />
          <span className="hidden sm:inline">CANLI AKIŞ</span>
          <span className="sm:hidden">●</span>
        </div>
      </div>
    </header>
  )
}
