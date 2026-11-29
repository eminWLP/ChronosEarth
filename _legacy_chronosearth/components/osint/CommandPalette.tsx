'use client'

import { useState, useEffect, useMemo, useRef, type FC, type ReactNode } from 'react'
import type { WorldEvent } from '@/types/event'
import { HOTSPOTS, type Hotspot } from './HotspotChips'
import { STRATEGIC_CHOKEPOINTS, type StrategicChokepoint } from '@/lib/data/chokepoints'
import { STRATEGIC_INFRASTRUCTURE, type StrategicAsset, INFRASTRUCTURE_CONFIG } from '@/lib/data/infrastructure'
import { PRESET_COUNTRIES, type CountryFocus } from '@/lib/data/countries'
import { CATEGORY_COLORS } from '@/lib/utils/categoryColors'
import {
  IconTarget,
  IconAlert,
  IconEye,
  IconReport,
  IconAnchor,
  IconGlobe,
  IconConflict,
  IconVolume,
  IconFire,
  IconGraph,
  IconDownload,
  IconFolder,
  IconSun,
  IconSatellite,
  IconShield,
  IconRadar,
  IconPlane,
  getCategoryIcon,
} from '@/lib/utils/icons'

interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
  events: WorldEvent[]
  onSelectEvent: (id: string) => void
  onSelectHotspot: (hotspot: Hotspot) => void
  onSelectChokepoint?: (cp: StrategicChokepoint) => void
  onSelectAsset?: (asset: StrategicAsset) => void
  onSelectCountry?: (country: CountryFocus) => void
  onJumpCoordinates?: (lat: number, lng: number) => void
  onToggleDefcon: () => void
  onResetView: () => void
  onToggleTerminator: () => void
  onToggleNightLights: () => void
  onToggleSatellite: () => void
  onToggleSpaceWeather?: () => void
  onToggleInfrastructure?: () => void
  onToggleFrontlines?: () => void
  onToggleEcoMode?: () => void
  onToggleVoice?: () => void
  onOpenSitrep: () => void
  onOpenChokepoints?: () => void
  onOpenInfrastructure?: () => void
  onOpenWatchlist?: () => void
  onExportGeoJSON?: () => void
  onExportCSV?: () => void
  onExportSITREP?: () => void
  onExportConfig?: () => void
  onImportConfig?: () => void
  onToggleCyberPanel?: () => void
  onToggleFlightRadar?: () => void
  onToggleThermal?: () => void
  onOpenGraph?: () => void
}

interface PaletteAction {
  id: string
  title: string
  subtitle?: string
  icon: ReactNode
  action: () => void
  group: 'country' | 'hotspot' | 'chokepoint' | 'infrastructure' | 'event' | 'command'
  color?: string
}

export const CommandPalette: FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  events,
  onSelectEvent,
  onSelectHotspot,
  onSelectChokepoint,
  onSelectAsset,
  onSelectCountry,
  onJumpCoordinates,
  onToggleDefcon,
  onResetView,
  onToggleTerminator,
  onToggleNightLights,
  onToggleSatellite,
  onToggleSpaceWeather,
  onToggleInfrastructure,
  onToggleFrontlines,
  onToggleEcoMode,
  onToggleVoice,
  onOpenSitrep,
  onOpenChokepoints,
  onOpenInfrastructure,
  onOpenWatchlist,
  onExportGeoJSON,
  onExportCSV,
  onExportSITREP,
  onExportConfig,
  onImportConfig,
  onToggleCyberPanel,
  onToggleFlightRadar,
  onToggleThermal,
  onOpenGraph,
}) => {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  // Filtered action items
  const items = useMemo<PaletteAction[]>(() => {
    const q = query.trim().toLowerCase()

    // 0. Koordinat Arama Kontrolü (Örn: "39.9, 32.8")
    const coordActions: PaletteAction[] = []
    const coordMatch = query.match(/^([-+]?\d{1,2}(?:\.\d+)?)[,\s]+([-+]?\d{1,3}(?:\.\d+)?)$/)
    if (coordMatch && onJumpCoordinates) {
      const lat = parseFloat(coordMatch[1])
      const lng = parseFloat(coordMatch[2])
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        coordActions.push({
          id: `coord-${lat}-${lng}`,
          title: `Koordinatına Uç: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          subtitle: '3B Kürede bu kesin koordinata kamera ile odaklan',
          icon: <IconTarget className="h-4 w-4" />,
          action: () => onJumpCoordinates(lat, lng),
          group: 'command' as const,
          color: '#06b6d4',
        })
      }
    }

    // 1. Sistem Komutları
    const commands: PaletteAction[] = ([
      ...coordActions,
      {
        id: 'cmd-defcon',
        title: 'DEFCON 1 Alarmını Aç / Kapat',
        subtitle: 'Sadece Seviye 3 Kritik olayları filtreler ve alarm sirenini tetikler',
        icon: <IconAlert className="h-4 w-4" />,
        action: onToggleDefcon,
        group: 'command' as const,
        color: '#ef4444',
      },
      ...(onOpenWatchlist
        ? [
            {
              id: 'cmd-watchlist',
              title: 'Bölgesel İzleme Listesi ve Geofence (Watchlist)',
              subtitle: 'Kritik ülkeleri ve alanları yönet, alarmları görüntüle',
              icon: <IconEye className="h-4 w-4" />,
              action: onOpenWatchlist,
              group: 'command' as const,
              color: '#f59e0b',
            },
          ]
        : []),
      {
        id: 'cmd-sitrep',
        title: 'Günlük Kriz Raporunu (SITREP) Görüntüle',
        subtitle: 'Küresel tehditlerin detaylı istihbarat brifingi ve panoya kopyalama',
        icon: <IconReport className="h-4 w-4" />,
        action: onOpenSitrep,
        group: 'command' as const,
        color: '#3b82f6',
      },
      ...(onOpenChokepoints
        ? [
            {
              id: 'cmd-chokepoints',
              title: 'Stratejik Deniz Boğazları Monitörü',
              subtitle: 'Hürmüz, Malakka, Süveyş ve Babülmendep gerilim analizi',
              icon: <IconAnchor className="h-4 w-4" />,
              action: onOpenChokepoints,
              group: 'command' as const,
              color: '#06b6d4',
            },
          ]
        : []),
      ...(onOpenInfrastructure
        ? [
            {
              id: 'cmd-infrastructure',
              title: 'Kritik Tesisler & Nükleer Santraller Paneli',
              subtitle: 'Zaporijya, Akkuyu, Natanz ve denizaltı veri kabloları listesi',
              icon: <IconGlobe className="h-4 w-4" />,
              action: onOpenInfrastructure,
              group: 'command' as const,
              color: '#a855f7',
            },
          ]
        : []),
      ...(onToggleInfrastructure
        ? [
            {
              id: 'cmd-toggle-infra',
              title: 'Küre Üzerinde Kritik Altyapıyı Aç / Kapat',
              subtitle: '3D Küre üzerinde nükleer tesis ve kablo ışıma halkaları',
              icon: <IconGlobe className="h-4 w-4" />,
              action: onToggleInfrastructure,
              group: 'command' as const,
              color: '#a855f7',
            },
          ]
        : []),
      ...(onToggleFrontlines
        ? [
            {
              id: 'cmd-toggle-frontlines',
              title: 'Aktif Askeri Cepheleri Aç / Kapat (Liveuamap)',
              subtitle: 'Ukrayna, Kızıldeniz, Tayvan ve Lübnan çatışma vektörleri',
              icon: <IconConflict className="h-4 w-4" />,
              action: onToggleFrontlines,
              group: 'command' as const,
              color: '#f97316',
            },
          ]
        : []),
      ...(onToggleEcoMode
        ? [
            {
              id: 'cmd-toggle-eco',
              title: 'Ekonomik Performans Modunu Aç / Kapat (Eco)',
              subtitle: 'Yerel donanım koruması: GPU piksel oranını 1.0x sınırlar',
              icon: <IconRadar className="h-4 w-4" />,
              action: onToggleEcoMode,
              group: 'command' as const,
              color: '#10b981',
            },
          ]
        : []),
      ...(onToggleVoice
        ? [
            {
              id: 'cmd-toggle-voice',
              title: 'Taktiksel Sesli Anons Sistemini Aç / Kapat',
              subtitle: 'Kritik Seviye 3 olayları ve DEFCON alarmlarını seslendirir',
              icon: <IconVolume className="h-4 w-4" />,
              action: onToggleVoice,
              group: 'command' as const,
              color: '#06b6d4',
            },
          ]
        : []),
      ...(onToggleThermal
        ? [
            {
              id: 'cmd-toggle-thermal',
              title: 'NASA FIRMS Termal & Yangın Uydu Katmanı (Y)',
              subtitle: 'Suomi-NPP VIIRS uydusundan küresel termal anomalileri aç/kapat',
              icon: <IconFire className="h-4 w-4" />,
              action: onToggleThermal,
              group: 'command' as const,
              color: '#f97316',
            },
          ]
        : []),
      ...(onOpenGraph
        ? [
            {
              id: 'cmd-open-graph',
              title: 'Palantir Gotham Çizge ve Ontoloji Analizcisi',
              subtitle: 'Kriz olayları, kritik boğazlar ve siber C2 düğümlerini ilişkisel çizgede analiz et (G)',
              icon: <IconGraph className="h-4 w-4" />,
              action: onOpenGraph,
              group: 'command' as const,
              color: '#06b6d4',
            },
          ]
        : []),
      ...(onExportSITREP
        ? [
            {
              id: 'cmd-export-sitrep',
              title: 'İstihbarat Durum Raporunu Markdown İndir (.md)',
              subtitle: 'O anki filtrelenmiş olayların taktiksel SITREP raporunu kaydeder',
              icon: <IconReport className="h-4 w-4" />,
              action: onExportSITREP,
              group: 'command' as const,
              color: '#60a5fa',
            },
          ]
        : []),
      ...(onExportConfig
        ? [
            {
              id: 'cmd-export-config',
              title: 'Kullanıcı Ayarlarını ve İzleme Listesini Yedekle (.json)',
              subtitle: 'Tüm tercihleri, izleme listesini ve modları JSON olarak indirir',
              icon: <IconFolder className="h-4 w-4" />,
              action: onExportConfig,
              group: 'command' as const,
              color: '#a78bfa',
            },
          ]
        : []),
      ...(onImportConfig
        ? [
            {
              id: 'cmd-import-config',
              title: 'Ayar Yedek Dosyasını Geri Yükle (.json)',
              subtitle: 'Daha önce kaydedilmiş .json ayar dosyasını sisteme yükler',
              icon: <IconFolder className="h-4 w-4" />,
              action: onImportConfig,
              group: 'command' as const,
              color: '#34d399',
            },
          ]
        : []),
      ...(onExportGeoJSON
        ? [
            {
              id: 'cmd-export-geojson',
              title: 'Olay Verilerini GeoJSON Olarak Dışa Aktar',
              subtitle: 'QGIS, ArcGIS ve Kepler.gl uyumlu harita katmanı indir',
              icon: <IconDownload className="h-4 w-4" />,
              action: onExportGeoJSON,
              group: 'command' as const,
              color: '#38bdf8',
            },
          ]
        : []),
      ...(onExportCSV
        ? [
            {
              id: 'cmd-export-csv',
              title: 'Olay Verilerini CSV Olarak Dışa Aktar',
              subtitle: 'Excel ve analiz tabloları için tam olay dökümü indir',
              icon: <IconDownload className="h-4 w-4" />,
              action: onExportCSV,
              group: 'command' as const,
              color: '#34d399',
            },
          ]
        : []),
      {
        id: 'cmd-reset',
        title: 'Kamera Bakış Açısını Sıfırla (Küresel Mod)',
        subtitle: 'Varsayılan küresel açıya dön ve otomatik dönüşü başlat',
        icon: <IconTarget className="h-4 w-4" />,
        action: onResetView,
        group: 'command' as const,
        color: '#10b981',
      },
      {
        id: 'cmd-terminator',
        title: 'Güneş Terminatörünü Aç / Kapat',
        subtitle: 'Gece ve gündüz sınır hattı projeksiyonu',
        icon: <IconSun className="h-4 w-4" />,
        action: onToggleTerminator,
        group: 'command' as const,
        color: '#eab308',
      },
      {
        id: 'cmd-night',
        title: 'Gece Şehir Işıkları / Karanlık Dokuyu Değiştir',
        subtitle: 'NASA gece ışıkları uydu haritası katmanı',
        icon: <IconGlobe className="h-4 w-4" />,
        action: onToggleNightLights,
        group: 'command' as const,
        color: '#818cf8',
      },
      {
        id: 'cmd-satellite',
        title: 'Canlı ISS Yörüngesini Aç / Kapat',
        subtitle: 'Uluslararası Uzay İstasyonu canlı telemetrisi ve yer izi',
        icon: <IconSatellite className="h-4 w-4" />,
        action: onToggleSatellite,
        group: 'command' as const,
        color: '#34d399',
      },
      ...(onToggleSpaceWeather
        ? [
            {
              id: 'cmd-spaceweather',
              title: 'NOAA Uzay Havası ve İyonosfer Monitörünü Aç / Kapat',
              subtitle: 'Gezegensel Kp-Index, jeomanyetik fırtına (G0-G5) ve GPS etki analizi',
              icon: <IconSun className="h-4 w-4" />,
              action: onToggleSpaceWeather,
              group: 'command' as const,
              color: '#f59e0b',
            },
          ]
        : []),
      ...(onToggleCyberPanel
        ? [
            {
              id: 'cmd-cyber-panel',
              title: 'Canlı Siber Tehdit Monitörünü Aç / Kapat',
              subtitle: 'Feodo Tracker C2 Botnet akışı: QakBot, Emotet, Dridex küresel dağılımı',
              icon: <IconShield className="h-4 w-4" />,
              action: onToggleCyberPanel,
              group: 'command' as const,
              color: '#ef4444',
            },
          ]
        : []),
      ...(onToggleFlightRadar
        ? [
            {
              id: 'cmd-flight-radar',
              title: 'Canlı ADS-B Uçuş Radarını Aç / Kapat (A)',
              subtitle: 'OpenSky Network: Kriz koridorları hava araçları, irtifa ve squawk kodları',
              icon: <IconPlane className="h-4 w-4" />,
              action: onToggleFlightRadar,
              group: 'command' as const,
              color: '#38bdf8',
            },
          ]
        : []),
    ] as PaletteAction[]).filter(
      (c) =>
        !q ||
        c.title.toLowerCase().includes(q) ||
        (c.subtitle && c.subtitle.toLowerCase().includes(q))
    )

    // 2. Ülke Odak Eylemleri
    const countryActions: PaletteAction[] = onSelectCountry
      ? PRESET_COUNTRIES.filter(
          (c) =>
            !q ||
            c.name.toLowerCase().includes(q) ||
            c.nameEn.toLowerCase().includes(q) ||
            c.code.toLowerCase() === q ||
            c.aliases.some((a) => a.toLowerCase().includes(q))
        )
          .slice(0, 6)
          .map((c) => ({
            id: `country-${c.code}`,
            title: `${c.name} (${c.code}) — Ülke Odaklı İzolasyon`,
            subtitle: `Kamerayı ${c.name} merkezine odaklar ve yalnızca buradaki olayları gösterir`,
            icon: <span className="font-mono text-[10px] font-bold text-emerald-400">{c.code}</span>,
            action: () => onSelectCountry(c),
            group: 'country' as const,
            color: '#10b981',
          }))
      : []

    // 3. Sıcak Kriz Odakları (Hotspots)
    const hotspots: PaletteAction[] = HOTSPOTS.filter(
      (h) =>
        !q ||
        h.label.toLowerCase().includes(q) ||
        h.shortLabel.toLowerCase().includes(q)
    ).map((h) => ({
      id: `hotspot-${h.id}`,
      title: `${h.label} (Kriz Bölgesi)`,
      subtitle: `Koordinat: ${h.lat.toFixed(2)}°, ${h.lng.toFixed(2)}°`,
      icon: <IconTarget className="h-4 w-4" />,
      action: () => onSelectHotspot(h),
      group: 'hotspot' as const,
      color: '#f97316',
    }))

    // 4. Stratejik Deniz Boğazları
    const chokepoints: PaletteAction[] = STRATEGIC_CHOKEPOINTS.filter(
      (cp) =>
        !q ||
        cp.name.toLowerCase().includes(q) ||
        cp.region.toLowerCase().includes(q) ||
        cp.significance.toLowerCase().includes(q)
    ).map((cp) => ({
      id: `cp-${cp.id}`,
      title: `${cp.name} (Deniz Boğazı / Koridor)`,
      subtitle: `${cp.region} · Günlük Geçiş: ${cp.dailyVessels || cp.oilTransitShare || 'Stratejik Koridor'}`,
      icon: <IconAnchor className="h-4 w-4" />,
      action: () => onSelectChokepoint?.(cp),
      group: 'chokepoint' as const,
      color: '#06b6d4',
    }))

    // 5. Kritik Küresel Altyapı
    const infrastructure: PaletteAction[] = STRATEGIC_INFRASTRUCTURE.filter(
      (asset) =>
        !q ||
        asset.name.toLowerCase().includes(q) ||
        asset.country.toLowerCase().includes(q) ||
        asset.details.toLowerCase().includes(q)
    ).map((asset) => {
      const cfg = INFRASTRUCTURE_CONFIG[asset.type]
      return {
        id: `infra-${asset.id}`,
        title: `${asset.name} (${cfg.label})`,
        subtitle: `${asset.country} · ${asset.details.slice(0, 60)}…`,
        icon: <IconGlobe className="h-4 w-4" />,
        action: () => onSelectAsset?.(asset),
        group: 'infrastructure' as const,
        color: cfg.color,
      }
    })

    // 6. Canlı Olaylar (Arama varsa ilk 8 olay)
    const eventActions: PaletteAction[] = events
      .filter(
        (e) =>
          q &&
          (e.title.toLowerCase().includes(q) ||
            e.country.toLowerCase().includes(q) ||
            e.source.toLowerCase().includes(q))
      )
      .slice(0, 8)
      .map((e) => ({
        id: `event-${e.id}`,
        title: e.title,
        subtitle: `${e.country} · ${e.source} · Şiddet: ${e.severity}/3`,
        icon: getCategoryIcon(e.category, 'h-4 w-4'),
        action: () => onSelectEvent(e.id),
        group: 'event' as const,
        color: CATEGORY_COLORS[e.category],
      }))

    return [...commands, ...countryActions, ...hotspots, ...chokepoints, ...infrastructure, ...eventActions]
  }, [
    query,
    events,
    onJumpCoordinates,
    onToggleDefcon,
    onOpenWatchlist,
    onOpenSitrep,
    onOpenChokepoints,
    onOpenInfrastructure,
    onToggleInfrastructure,
    onToggleFrontlines,
    onToggleEcoMode,
    onToggleVoice,
    onExportSITREP,
    onExportConfig,
    onImportConfig,
    onExportGeoJSON,
    onExportCSV,
    onResetView,
    onToggleTerminator,
    onToggleNightLights,
    onToggleSatellite,
    onToggleSpaceWeather,
    onToggleCyberPanel,
    onToggleFlightRadar,
    onToggleThermal,
    onOpenGraph,
    onSelectCountry,
    onSelectHotspot,
    onSelectChokepoint,
    onSelectAsset,
    onSelectEvent,
  ])

  // Reset selection index when query changes
  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  // Keyboard navigation inside palette
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, items.length))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => (prev - 1 + items.length) % Math.max(1, items.length))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        if (items[selectedIndex]) {
          items[selectedIndex].action()
          onClose()
        }
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, items, selectedIndex, onClose])

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md"
        aria-hidden="true"
      />

      {/* Palette Container */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Komuta ve Hızlı Arama Paleti"
        className="scale-in fixed left-1/2 top-[16%] z-55 w-full max-w-xl -translate-x-1/2 rounded-2xl border border-white/15 bg-zinc-950/98 shadow-[0_25px_80px_rgba(0,0,0,0.9)] backdrop-blur-2xl overflow-hidden"
      >
        {/* Search Input Box */}
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-5 w-5 text-zinc-400 flex-shrink-0"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ülke ara, koordinat yaz (örn: 39.9, 32.8) veya komut çalıştır…"
            className="w-full bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none font-medium"
          />
          <div className="flex items-center gap-1">
            <kbd className="rounded border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9px] text-zinc-400">
              ESC
            </kbd>
          </div>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="max-h-[380px] overflow-y-auto p-2 scrollbar-none space-y-1"
        >
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              Eşleşen komut, ülke veya olay bulunamadı.
            </div>
          ) : (
            items.map((item, idx) => {
              const isSelected = idx === selectedIndex
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    item.action()
                    onClose()
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-left transition-all ${
                    isSelected
                      ? 'bg-blue-600/20 text-white border border-blue-500/40 shadow-sm'
                      : 'text-zinc-300 hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-sm flex-shrink-0 bg-white/[0.04]"
                      style={{ color: item.color }}
                    >
                      {item.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate text-zinc-100">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="text-[10px] text-zinc-500 truncate">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>

                  <span className="text-[9px] uppercase tracking-wider font-mono px-2 py-0.5 rounded border border-white/5 bg-white/[0.03] text-zinc-500 flex-shrink-0 ml-2">
                    {item.group === 'country'
                      ? 'ÜLKE'
                      : item.group === 'command'
                      ? 'KOMUT'
                      : item.group === 'hotspot'
                      ? 'KRİZ'
                      : item.group === 'chokepoint'
                      ? 'BOĞAZ'
                      : item.group === 'infrastructure'
                      ? 'TESİS'
                      : 'OLAY'}
                  </span>
                </button>
              )
            })
          )}
        </div>

        {/* Footer info bar */}
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 text-[10px] text-zinc-500 bg-white/[0.01]">
          <div className="flex items-center gap-3">
            <span>↑↓ ile gezin</span>
            <span>↵ ile çalıştır</span>
            <span>ESC ile kapat</span>
          </div>
          <span className="font-mono text-zinc-400">
            {items.length} sonuç
          </span>
        </div>
      </div>
    </>
  )
}
