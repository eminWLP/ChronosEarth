'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { GlobeContainer } from '@/components/globe/GlobeContainer'
import { Header } from '@/components/layout/Header'
import { StatusBar } from '@/components/layout/StatusBar'
import { useLiveFeed } from '@/lib/hooks/useLiveFeed'
import { LiveFeedSidebar } from '@/components/osint/LiveFeedSidebar'
import { AnalyticsBar } from '@/components/osint/AnalyticsBar'
import { QuickControls } from '@/components/osint/QuickControls'
import { EventDetailDrawer } from '@/components/osint/EventDetailDrawer'
import { TimelineSlider, type TimeRangeHours } from '@/components/osint/TimelineSlider'
import { CrisisSummaryPanel } from '@/components/osint/CrisisSummaryPanel'
import { CorrelationDrawer } from '@/components/osint/CorrelationDrawer'
import { HotspotChips, type Hotspot } from '@/components/osint/HotspotChips'
import { SatelliteCard } from '@/components/osint/SatelliteCard'
import { CommandPalette } from '@/components/osint/CommandPalette'
import { ChokepointsPanel } from '@/components/osint/ChokepointsPanel'
import { InfrastructurePanel } from '@/components/osint/InfrastructurePanel'
import { WatchlistModal } from '@/components/osint/WatchlistModal'
import { TacticalReticle } from '@/components/globe/TacticalReticle'
import { type StrategicChokepoint } from '@/lib/data/chokepoints'
import { type StrategicAsset } from '@/lib/data/infrastructure'
import { PRESET_COUNTRIES, type CountryFocus, eventMatchesCountry } from '@/lib/data/countries'
import { loadWatchlist, filterEventsByWatchlist } from '@/lib/utils/watchlist'
import {
  exportEventsToGeoJSON,
  exportEventsToCSV,
  exportSITREPReport,
  exportUserSettings,
  validateAndImportUserSettings,
  triggerFileDownload,
  type AppSettings,
} from '@/lib/utils/exporter'
import { Toast, type ToastMessage } from '@/components/ui/Toast'
import { useSatellite } from '@/lib/hooks/useSatellite'
import { useSpaceWeather } from '@/lib/hooks/useSpaceWeather'
import { useCyberThreats } from '@/lib/hooks/useCyberThreats'
import { useCveFeed } from '@/lib/hooks/useCveFeed'
import { useFlightRadar } from '@/lib/hooks/useFlightRadar'
import { SpaceWeatherCard } from '@/components/osint/SpaceWeatherCard'
import { CyberThreatPanel } from '@/components/osint/CyberThreatPanel'
import { FlightRadarPanel } from '@/components/osint/FlightRadarPanel'
import { GraphViewModal } from '@/components/osint/GraphViewModal'
import { SituationSummaryBar } from '@/components/osint/SituationSummaryBar'
import { GlobeLegend } from '@/components/globe/GlobeLegend'
import { FALLBACK_CYBER_REPORT } from '@/lib/api/cyber'
import { useNewsRss } from '@/lib/hooks/useNewsRss'
import { useThermalFirms } from '@/lib/hooks/useThermalFirms'
import { soundEngine } from '@/lib/utils/audio'
import { tacticalVoice } from '@/lib/utils/tacticalVoice'
import type { EventCategory } from '@/types/event'
import type { StrategicTheater } from '@/lib/api/opensky'

export default function HomePage() {
  const { events, arcs, rings, counts, generatedAt, isLoading, isValidating, isError, refresh } =
    useLiveFeed()

  // Durum Y�netimi
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [secondaryEventId, setSecondaryEventId] = useState<string | null>(null)
  const [activeCategory, setActiveCategory] = useState<EventCategory | 'all'>('all')
  const [timeRange, setTimeRange] = useState<TimeRangeHours>('all')
  const [selectedCountry, setSelectedCountry] = useState<CountryFocus | null>(null)

  // Paneller
  const [isFeedOpen, setIsFeedOpen] = useState(true)
  const [isSitrepOpen, setIsSitrepOpen] = useState(false)
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false)
  const [isChokepointsOpen, setIsChokepointsOpen] = useState(false)
  const [isInfrastructureOpen, setIsInfrastructureOpen] = useState(false)
  const [isWatchlistOpen, setIsWatchlistOpen] = useState(false)
  const [isSatelliteCardOpen, setIsSatelliteCardOpen] = useState(false)
  const [isSpaceWeatherCardOpen, setIsSpaceWeatherCardOpen] = useState(false)
  const [isCyberPanelOpen, setIsCyberPanelOpen] = useState(false)
  const [isFlightRadarOpen, setIsFlightRadarOpen] = useState(false)
  const [isGraphModalOpen, setIsGraphModalOpen] = useState(false)
  const [graphRootId, setGraphRootId] = useState<string | null>(null)

  // Katmanlar ve Donan�m
  const [showInfrastructure, setShowInfrastructure] = useState(false)
  const [showFrontlines, setShowFrontlines] = useState(false)
  const [showSpaceWeather, setShowSpaceWeather] = useState(false)
  const [ecoMode, setEcoMode] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [cameraPov, setCameraPov] = useState<{ lat: number; lng: number; altitude: number } | null>(null)
  const [showArcs, setShowArcs] = useState(true)
  const [showRings, setShowRings] = useState(true)
  const [showBorders, setShowBorders] = useState(true)
  const [showHeatmap, setShowHeatmap] = useState(false)
  const [showTerminator, setShowTerminator] = useState(true)
  const [showNightLights, setShowNightLights] = useState(true)
  const [showSatellite, setShowSatellite] = useState(true)
  const [showThermal, setShowThermal] = useState(true)
  const [showFlights, setShowFlights] = useState(false)
  const [flightTheater, setFlightTheater] = useState<StrategicTheater>('middle_east')
  const [defconMode, setDefconMode] = useState(false)
  const [minSeverity, setMinSeverity] = useState<number>(1)
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null)
  const [isMuted, setIsMuted] = useState(true)
  const [autoRotate, setAutoRotate] = useState(true)
  const [resetCounter, setResetCounter] = useState(0)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const configFileInputRef = useRef<HTMLInputElement>(null)
  const { satellite } = useSatellite(showSatellite)
  const {
    spaceWeather,
    isValidating: isSpaceWeatherValidating,
    refreshSpaceWeather,
  } = useSpaceWeather(showSpaceWeather || isSpaceWeatherCardOpen)
  const {
    cyberReport,
    isValidating: isCyberValidating,
    refreshCyberThreats,
  } = useCyberThreats(isCyberPanelOpen)

  const { cveReport } = useCveFeed(isCyberPanelOpen)

    const {
    flightReport,
    flights,
    emergencyFlights,
    isValidating: isFlightValidating,
    refreshFlights,
  } = useFlightRadar(flightTheater, isFlightRadarOpen || showFlights)

  const { newsReport } = useNewsRss(true) // S�rekli aktif � hafif 10dk polling
  const { thermalReport } = useThermalFirms(showThermal)

  // Birle�ik Olay Havuzu (Canl� Ak�� + RSS Haberleri + NASA FIRMS Termal)
  const mergedEvents = useMemo(() => {
    const rssEventIds = new Set(newsReport.events.map((e) => e.id))
    const baseEvents = events.filter((e) => !rssEventIds.has(e.id))
    const thermalEvents = showThermal ? thermalReport.events : []
    return [...baseEvents, ...newsReport.events, ...thermalEvents]
  }, [events, newsReport.events, thermalReport.events, showThermal])

  // Birle�ik Nab�z Halkalar� (Sismik/�at��ma + NASA FIRMS Yang�n/Termal)
  const combinedRings = useMemo(() => {
    const flightRings = (showFlights || isFlightRadarOpen)
      ? emergencyFlights.map((f) => ({
          id: `emergency-flight-ring-${f.icao24}`,
          lat: f.lat,
          lng: f.lng,
          maxR: 3,
          propagationSpeed: 2,
          repeatPeriod: 800,
          color: '#ef4444',
        }))
      : []

    if (!showThermal || !thermalReport.rings.length) return [...rings, ...flightRings]
    return [...rings, ...thermalReport.rings, ...flightRings]
  }, [rings, thermalReport.rings, showThermal, emergencyFlights, showFlights, isFlightRadarOpen])

  // �zleme listesi alarmlar� say�s� (Birle�ik canl� ak�� �zerinden)
  const watchedAlertCount = useMemo(() => {
    const list = loadWatchlist()
    return filterEventsByWatchlist(mergedEvents, list).length
  }, [mergedEvents])

  // Ho� geldiniz bildirimi
  useEffect(() => {
    setToast({
      id: 'welcome',
      title: 'İstihbarat Ağı Bağlandı',
      description: 'GDELT 2.0, USGS, NASA EONET, ISS, NOAA SWPC ve Feodo Tracker siber akışı aktif.',
      type: 'success',
    })
  }, [])

  // Hata bildirimi
  useEffect(() => {
    if (isError) {
      setToast({
        id: 'error-feed',
        title: 'Ağ Bağlantı Uyarısı',
        description: 'Bazı dış kaynaklar geçici olarak önbellekten sunuluyor.',
        type: 'warning',
      })
    }
  }, [isError])

  // Mod�l 1: �ift G�r�n�m (K�resel / �lke �zolasyonu) & Zaman & Kategori Filtresi
  const displayEvents = useMemo(() => {
    const now = Date.now()

    return mergedEvents.filter((e) => {
      // 1. �lke Odakl� �zolasyon Filtresi
      if (selectedCountry && !eventMatchesCountry(e.country, selectedCountry)) {
        return false
      }

      // 2. Kategori filtresi
      if (activeCategory !== 'all' && e.category !== activeCategory) {
        return false
      }

      // 3. �iddet Seviyesi filtresi
      if (e.severity < minSeverity) {
        return false
      }

      // 4. Zaman Makinesi filtresi
      if (timeRange !== 'all') {
        const eventTime = new Date(e.timestamp).getTime()
        const diffHours = (now - eventTime) / (1000 * 60 * 60)
        if (diffHours > Number(timeRange)) {
          return false
        }
      }

      return true
    })
  }, [mergedEvents, selectedCountry, activeCategory, minSeverity, timeRange])

  // Se�ili olay � Birle�ik havuzdan aran�r (RSS ve Feodo siber olaylar� dahil)
  const selectedEvent = useMemo(() => {
    if (!selectedEventId) return null
    return mergedEvents.find((e) => e.id === selectedEventId) ?? null
  }, [selectedEventId, mergedEvents])

  // �kinci se�ili olay (Korelasyon analizi i�in)
  const secondaryEvent = useMemo(() => {
    if (!secondaryEventId) return null
    return mergedEvents.find((e) => e.id === secondaryEventId) ?? null
  }, [secondaryEventId, mergedEvents])

  // Jeodezik �l��m yay�n� arcs listesine dahil et
  const combinedArcs = useMemo(() => {
    const list = [...arcs]
    if (selectedEventId && secondaryEventId) {
      const p = events.find((e) => e.id === selectedEventId)
      const s = events.find((e) => e.id === secondaryEventId)
      if (p && s) {
        list.push({
          id: 'measure-arc',
          startLat: p.lat,
          startLng: p.lng,
          endLat: s.lat,
          endLng: s.lng,
          color: ['rgba(6, 182, 212, 0.95)', 'rgba(59, 130, 246, 0.95)'],
          category: 'diplomacy',
          stroke: 2.5,
          label: `Jeodezik �l��m Hatt� (${p.country} ? ${s.country})`,
        })
      }
    }
    return list
  }, [arcs, selectedEventId, secondaryEventId, events])

  // Olay se�imi (�ift y�nl� senkronizasyon & ses)
  const handleSelectEvent = useCallback(
    (id: string | null) => {
      if (!id) {
        setSelectedEventId(null)
        setSecondaryEventId(null)
        return
      }

      // �ift se�im korelasyon modu
      if (selectedEventId && selectedEventId !== id && !secondaryEventId) {
        setSecondaryEventId(id)
        soundEngine.playSonarPulse()
        setToast({
          id: 'correlation-active',
          title: 'Jeodezik Mesafe & Korelasyon Analizi',
          description: '�ki hedef aras�nda jeodezik hat olu�turuldu.',
          type: 'info',
        })
        return
      }

      setSelectedEventId(id)
      setSecondaryEventId(null)
      const target = events.find((e) => e.id === id)
      if (target?.severity === 3) {
        soundEngine.playAlertTone()
        if (voiceEnabled) {
          tacticalVoice.announce(`Kritik istihbarat: ${target.title.slice(0, 75)}`, 'urgent')
        }
      } else {
        soundEngine.playLockBeep()
      }
    },
    [events, selectedEventId, secondaryEventId, voiceEnabled]
  )

  // Mod�l 1: �lke Se�imi (Kamera Yumu�ak U�u�u & Olay �zolasyonu)
  const handleSelectCountry = useCallback((country: CountryFocus | null) => {
    setSelectedCountry(country)
    setSelectedEventId(null)
    setSecondaryEventId(null)

    if (country) {
      setActiveHotspot({
        id: `country-${country.code}`,
        label: `${country.flag} ${country.name}`,
        shortLabel: country.code,
        lat: country.lat,
        lng: country.lng,
        altitude: country.altitude,
        severity: 2,
      })
      soundEngine.playSonarPulse()
      setToast({
        id: `country-focus-${country.code}`,
        title: `${country.flag} ${country.name} Odak Modu`,
        description: 'Kamera �lkeye y�nlendirildi, di�er k�resel olaylar izole edildi.',
        type: 'info',
      })
    } else {
      setActiveHotspot(null)
      soundEngine.playLockBeep()
      setToast({
        id: 'country-reset',
        title: 'K�resel G�r�n�me D�n�ld�',
        description: 'T�m d�nya olaylar� ve istatistikleri ak��a dahil edildi.',
        type: 'info',
      })
    }
  }, [])

  // Koordinat Do�rudan Odaklanma (Jump to coordinates)
  const handleJumpCoordinates = useCallback((lat: number, lng: number, title?: string) => {
    setActiveHotspot({
      id: `coord-${lat.toFixed(3)}-${lng.toFixed(3)}`,
      label: title || `Hedef: ${lat.toFixed(3)}, ${lng.toFixed(3)}`,
      shortLabel: 'Koordinat',
      lat,
      lng,
      altitude: 1.15,
      severity: 2,
    })
    soundEngine.playSonarPulse()
    setToast({
      id: 'jump-coord',
      title: 'Koordinata U�uldu',
      description: `${lat.toFixed(4)}, ${lng.toFixed(4)} odakland�.`,
      type: 'info',
    })
  }, [])

  // S�cak Kriz B�lgesi Se�imi
  const handleSelectHotspot = useCallback((spot: Hotspot) => {
    setActiveHotspot(spot)
    setSelectedEventId(null)
    setSecondaryEventId(null)
    soundEngine.playSonarPulse()
    setToast({
      id: `hotspot-${spot.id}`,
      title: spot.label,
      description: 'Kamera stratejik kriz b�lgesine y�nlendirildi.',
      type: 'info',
    })
  }, [])

  // Stratejik Deniz Bo�az�na Odaklanma
  const handleFocusChokepoint = useCallback((cp: StrategicChokepoint) => {
    setActiveHotspot({
      id: `cp-${cp.id}`,
      label: `${cp.name} (Bo�az)`,
      shortLabel: cp.name,
      lat: cp.lat,
      lng: cp.lng,
      altitude: 1.4,
      severity: 2,
    })
    setSelectedEventId(null)
    setSecondaryEventId(null)
    soundEngine.playSonarPulse()
    setToast({
      id: `chokepoint-${cp.id}`,
      title: `${cp.name} Deniz Koridoru`,
      description: 'Kamera stratejik deniz ticaret ge�idine y�nlendirildi.',
      type: 'info',
    })
  }, [])

  // Kritik K�resel Altyap�ya Odaklanma
  const handleFocusAsset = useCallback((asset: StrategicAsset) => {
    setActiveHotspot({
      id: `infra-${asset.id}`,
      label: asset.name,
      shortLabel: asset.name.split(' ')[0],
      lat: asset.lat,
      lng: asset.lng,
      altitude: 1.25,
      severity: asset.status === 'RİSK ALTINDA' ? 3 : 2,
    })
    setSelectedEventId(null)
    setSecondaryEventId(null)
    soundEngine.playSonarPulse()
    setToast({
      id: `infra-${asset.id}`,
      title: asset.name,
      description: `${asset.country} � ${asset.details.slice(0, 50)}�`,
      type: asset.status === 'RİSK ALTINDA' ? 'warning' : 'info',
    })
  }, [])

  // Mod�l 6: GeoJSON, CSV ve Markdown SITREP Raporu �ndirme
  const handleExportGeoJSON = useCallback(() => {
    const geojson = exportEventsToGeoJSON(displayEvents)
    triggerFileDownload(geojson, `chronosearth-events-${Date.now()}.geojson`, 'application/geo+json')
    soundEngine.playLockBeep()
    setToast({
      id: 'export-geojson',
      title: 'GeoJSON D��a Aktar�ld�',
      description: `${displayEvents.length} olay co�rafi katman olarak indirildi.`,
      type: 'success',
    })
  }, [displayEvents])

  const handleExportCSV = useCallback(() => {
    const csv = exportEventsToCSV(displayEvents)
    triggerFileDownload(csv, `chronosearth-events-${Date.now()}.csv`, 'text/csv')
    soundEngine.playLockBeep()
    setToast({
      id: 'export-csv',
      title: 'CSV Tablosu D��a Aktar�ld�',
      description: `${displayEvents.length} olay Excel uyumlu CSV olarak indirildi.`,
      type: 'success',
    })
  }, [displayEvents])

  const handleExportSITREP = useCallback(() => {
    const threatScore = Math.min(100, Math.round(displayEvents.length * 2.2))
    const md = exportSITREPReport(displayEvents, {
      focusTitle: selectedCountry
        ? `${selectedCountry.name} (${selectedCountry.code}) Odakl� �zolasyon`
        : 'K�resel G�r�n�m (T�m D�nya)',
      threatScore,
      spaceWeatherKp: spaceWeather?.kpIndex,
      geomagneticStormLevel: spaceWeather?.stormLevel,
      activeCyberBotnetCount: cyberReport?.activeBotnetCount,
    })
    triggerFileDownload(md, `CHRONOSEARTH-SITREP-${Date.now()}.md`, 'text/markdown')
    soundEngine.playLockBeep()
    setToast({
      id: 'export-sitrep',
      title: '�stihbarat Raporu �ndirildi (SITREP)',
      description: `${displayEvents.length} olay taktiksel Markdown raporu olarak kaydedildi.`,
      type: 'success',
    })
  }, [displayEvents, selectedCountry, spaceWeather, cyberReport])

  // Mod�l 6: Ayarlar� JSON Olarak Yedekleme & Geri Y�kleme
  const handleExportConfig = useCallback(() => {
    const settings: AppSettings = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ecoMode,
      isMuted,
      voiceEnabled,
      showFrontlines,
      showInfrastructure,
      showTerminator,
      showNightLights,
      showSatellite,
      showHeatmap,
      defconMode,
      minSeverity,
      countryFocusCode: selectedCountry?.code || null,
      watchlist: loadWatchlist(),
    }
    const jsonStr = exportUserSettings(settings)
    triggerFileDownload(jsonStr, `chronosearth-config-${Date.now()}.json`, 'application/json')
    soundEngine.playLockBeep()
    setToast({
      id: 'export-config',
      title: 'Sistem Tercihleri Yedeklendi',
      description: '�zleme listesi ve t�m ayarlar .json olarak indirildi.',
      type: 'success',
    })
  }, [
    ecoMode,
    isMuted,
    voiceEnabled,
    showFrontlines,
    showInfrastructure,
    showTerminator,
    showNightLights,
    showSatellite,
    showHeatmap,
    defconMode,
    minSeverity,
    selectedCountry,
  ])

  const handleImportConfigFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const content = ev.target?.result as string
      const parsed = validateAndImportUserSettings(content)
      if (!parsed) {
        setToast({
          id: 'import-error',
          title: 'Ayar Dosyas� Ge�ersiz',
          description: 'JSON format� uyumsuz veya bozuk.',
          type: 'error',
        })
        return
      }

      setEcoMode(parsed.ecoMode)
      setIsMuted(parsed.isMuted)
      setVoiceEnabled(parsed.voiceEnabled)
      setShowFrontlines(parsed.showFrontlines)
      setShowInfrastructure(parsed.showInfrastructure)
      setShowTerminator(parsed.showTerminator)
      setShowNightLights(parsed.showNightLights)
      setShowSatellite(parsed.showSatellite)
      setShowHeatmap(parsed.showHeatmap)
      setMinSeverity(parsed.minSeverity)
      if (parsed.countryFocusCode) {
        const found = PRESET_COUNTRIES.find((c) => c.code === parsed.countryFocusCode)
        if (found) setSelectedCountry(found)
      } else {
        setSelectedCountry(null)
      }
      soundEngine.playSonarPulse()
      setToast({
        id: 'import-success',
        title: 'Ayar Dosyas� Y�klendi',
        description: 'T�m tercihler ve izleme listesi ba�ar�yla geri y�klendi.',
        type: 'success',
      })
    }
    reader.readAsText(file)
    e.target.value = ''
  }, [])

  // Mod Toggle Fonksiyonlar�
  const handleToggleDefcon = useCallback(() => {
    setDefconMode((prev) => {
      const next = !prev
      if (next) {
        setMinSeverity(3)
        soundEngine.playAlertTone()
        if (voiceEnabled) {
          tacticalVoice.announce('Dikkat! DEFCON 1 alarm� aktif. Kritik tehditler taran�yor.', 'urgent')
        }
        setToast({
          id: 'defcon-alert',
          title: 'DEFCON 1 ALARMI AKT�F',
          description: 'Sadece Seviye 3 Kritik Olaylar S�z�l�yor.',
          type: 'error',
        })
      } else {
        setMinSeverity(1)
        soundEngine.playLockBeep()
        setToast({
          id: 'defcon-clear',
          title: 'DEFCON Normale D�nd�',
          description: 'T�m olaylar ve tehditler ak��a dahil edildi.',
          type: 'info',
        })
      }
      return next
    })
  }, [voiceEnabled])

  const handleToggleFrontlines = useCallback(() => {
    setShowFrontlines((prev) => {
      const next = !prev
      soundEngine.playSonarPulse()
      setToast({
        id: 'frontlines-toggle',
        title: next ? 'Aktif �at��ma Cepheleri A��ld�' : 'Cephe Hatlar� Gizlendi',
        description: next
          ? 'Ukrayna, Orta Do�u ve Tayvan aktif askeri hatlar� g�steriliyor.'
          : 'Cephe hatlar� kald�r�ld�.',
        type: 'info',
      })
      return next
    })
  }, [])

  const handleToggleEcoMode = useCallback(() => {
    setEcoMode((prev) => {
      const next = !prev
      soundEngine.playLockBeep()
      setToast({
        id: 'eco-toggle',
        title: next ? 'Ekonomik Donan�m Modu (Eco)' : 'Y�ksek Kalite Render Modu',
        description: next
          ? 'GPU piksel doldurma oran� 1.0x s�n�rland�, donan�m �s�s� d���r�ld�.'
          : 'Tam ��z�n�rl�k ve standart render devrede.',
        type: 'info',
      })
      return next
    })
  }, [])

  const handleToggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev
      tacticalVoice.setEnabled(next)
      if (next) {
        tacticalVoice.announce('Taktiksel sesli uyar� sistemi devrede.', 'normal')
      }
      setToast({
        id: 'voice-toggle',
        title: next ? 'Sesli Uyar� Sistemi Aktif' : 'Sesli Uyar� Devre D���',
        description: next
          ? 'Kritik olaylar ve alarmlar sesli olarak anons edilecek.'
          : 'Sesli uyar�lar susturuldu.',
        type: 'info',
      })
      return next
    })
  }, [])

  const handleToggleSpaceWeather = useCallback(() => {
    setIsSpaceWeatherCardOpen((prev) => {
      const next = !prev
      setShowSpaceWeather(next)
      if (next) {
        soundEngine.playSonarPulse()
        setToast({
          id: 'spaceweather-toggle',
          title: 'NOAA Uzay Havas� & �yonosfer',
          description: 'Gezegensel Kp indeksi ve GPS sinyal bozulma seviyesi a��ld�.',
          type: 'info',
        })
      }
      return next
    })
  }, [])

  const handleToggleThermal = useCallback(() => {
    setShowThermal((prev) => {
      const next = !prev
      soundEngine.playSonarPulse()
      setToast({
        id: 'thermal-toggle',
        title: next ? 'NASA FIRMS Termal Katman� A��ld�' : 'Termal Uydu Katman� Gizlendi',
        description: next
          ? 'Suomi-NPP VIIRS 24 saatlik aktif yang�n ve termal patlama anomalileri g�steriliyor.'
          : 'Termal uydu anomalileri gizlendi.',
        type: 'info',
      })
      return next
    })
  }, [])

  const handleOpenGraph = useCallback((entityId?: string) => {
    if (entityId) {
      setGraphRootId(entityId)
    }
    setIsGraphModalOpen(true)
    soundEngine.playLockBeep()
  }, [])

  // Klavye k�sayollar�
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault()
        setIsCommandPaletteOpen((prev) => !prev)
        return
      }

      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return
      }

      if (e.key === 'Escape') {
        setSelectedEventId(null)
        setSecondaryEventId(null)
        setIsFeedOpen(false)
        setIsSitrepOpen(false)
        setIsCommandPaletteOpen(false)
        setIsSatelliteCardOpen(false)
        setIsSpaceWeatherCardOpen(false)
        setIsCyberPanelOpen(false)
        setIsChokepointsOpen(false)
        setIsInfrastructureOpen(false)
        setIsWatchlistOpen(false)
        setIsGraphModalOpen(false)
      } else if (e.code === 'Space') {
        e.preventDefault()
        setAutoRotate((prev) => !prev)
      } else if (e.key === 't' || e.key === 'T') {
        setShowTerminator((prev) => !prev)
      } else if (e.key === 'n' || e.key === 'N') {
        setShowNightLights((prev) => !prev)
      } else if (e.key === 's' || e.key === 'S') {
        setShowSatellite((prev) => !prev)
      } else if (e.key === 'k' || e.key === 'K') {
        handleToggleSpaceWeather()
      } else if (e.key === 'a' || e.key === 'A') {
        setIsFlightRadarOpen((prev) => !prev)
        setShowFlights((prev) => !prev)
        soundEngine.playSonarPulse()
      } else if (e.key === 'c' || e.key === 'C') {
        setIsCyberPanelOpen((prev) => !prev)
      } else if (e.key === 'y' || e.key === 'Y') {
        handleToggleThermal()
      } else if (e.key === 'g' || e.key === 'G') {
        setIsGraphModalOpen((prev) => !prev)
      } else if (e.key === 'm' || e.key === 'M') {
        setIsChokepointsOpen((prev) => !prev)
      } else if (e.key === 'i' || e.key === 'I') {
        setShowInfrastructure((prev) => !prev)
      } else if (e.key === 'w' || e.key === 'W') {
        setIsWatchlistOpen((prev) => !prev)
      } else if (e.key === 'f' || e.key === 'F') {
        handleToggleFrontlines()
      } else if (e.key === 'e' || e.key === 'E') {
        handleToggleEcoMode()
      } else if (e.key === 'v' || e.key === 'V') {
        handleToggleVoice()
      } else if (e.key === 'd' || e.key === 'D') {
        handleToggleDefcon()
      }
    },
    [
      handleToggleDefcon,
      handleToggleFrontlines,
      handleToggleEcoMode,
      handleToggleVoice,
      handleToggleSpaceWeather,
      handleToggleThermal,
    ]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  const handleResetView = () => {
    setSelectedEventId(null)
    setSecondaryEventId(null)
    setSelectedCountry(null)
    setActiveHotspot(null)
    setAutoRotate(true)
    setResetCounter((prev) => prev + 1)
    soundEngine.playLockBeep()
    setToast({
      id: 'reset',
      title: 'Kamera S�f�rland�',
      description: 'Varsay�lan k�resel a��ya d�n�ld�.',
      type: 'info',
    })
  }

  const handleToggleAudio = () => {
    const nowMuted = soundEngine.toggleMute()
    setIsMuted(nowMuted)
    setToast({
      id: 'audio',
      title: nowMuted ? 'Taktiksel Sesler Kapat�ld�' : 'Taktiksel Sesler A��ld�',
      description: nowMuted ? 'Sessiz izleme modu.' : 'Akustik hedefleme ve bildirimler devrede.',
      type: 'info',
    })
  }

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-zinc-950 font-sans select-none">
      {/* Gizli Ayar Dosyas� Y�kleme Inputu */}
      <input
        type="file"
        ref={configFileInputRef}
        accept=".json"
        onChange={handleImportConfigFile}
        className="hidden"
        aria-hidden="true"
      />

      {/* 1. �st Ba�l�k (G�r�n�m Se�ici, Arama, Watchlist, Tehdit Endeksi) */}
      <Header
        events={mergedEvents}
        defconMode={defconMode}
        selectedCountry={selectedCountry}
        onSelectCountry={handleSelectCountry}
        onOpenSearch={() => setIsCommandPaletteOpen(true)}
        onOpenChokepoints={() => setIsChokepointsOpen(true)}
        onOpenWatchlist={() => setIsWatchlistOpen(true)}
        onOpenGraph={() => handleOpenGraph()}
        watchedAlertCount={watchedAlertCount}
        onExportSITREP={handleExportSITREP}
      />

      {/* 1b. Taktiksel Merkez Hedefleme Art�s� (HUD Reticle) */}
      <TacticalReticle show={true} defconMode={defconMode} cameraPov={cameraPov} />

      {/* 2. �st Merkez Kategori Analiz Saya�lar� */}
      <AnalyticsBar
        counts={counts}
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          setActiveCategory(cat)
          soundEngine.playLockBeep()
        }}
        defconMode={defconMode}
        onToggleDefcon={handleToggleDefcon}
      />

      {/* DEFCON 1 K�rm�z� Taktiksel Kriz �er�evesi */}
      {defconMode && (
        <div
          className="pointer-events-none fixed inset-0 z-20 border-[3px] border-red-500/70 shadow-[inset_0_0_80px_rgba(239,68,68,0.4)] animate-pulse"
          aria-hidden="true"
        />
      )}

      {/* 3. 3D K�re Katmanlar� */}
      <GlobeContainer
        key={`globe-${resetCounter}`}
        events={displayEvents}
        arcs={combinedArcs}
        rings={combinedRings}
        selectedEventId={selectedEventId}
        onEventSelect={handleSelectEvent}
        showArcs={showArcs}
        showRings={showRings}
        showBorders={showBorders}
        showHeatmap={showHeatmap}
        showInfrastructure={showInfrastructure}
        showFrontlines={showFrontlines}
        ecoMode={ecoMode}
        showTerminator={showTerminator}
        showNightLights={showNightLights}
        focusTarget={activeHotspot}
        autoRotate={autoRotate}
        satellite={satellite}
        showSatellite={showSatellite}
        flights={flights}
        showFlights={showFlights || isFlightRadarOpen}
        onSatelliteSelect={() => {
          setIsSatelliteCardOpen(true)
          soundEngine.playSonarPulse()
        }}
        onCameraChange={setCameraPov}
      />

      {/* 3b. K�re G�sterge Anahtar� (Legend) � Sol Alt */}
      <GlobeLegend />

      {/* 3c. Anl�k Durum �zeti � Alt Merkez (Plain-language situational awareness) */}
      <SituationSummaryBar events={displayEvents} />

      {/* 4. SA� TARAF: Canl� �stihbarat Ak��� (OSINT Feed) */}
      <LiveFeedSidebar
        events={displayEvents}
        selectedEventId={selectedEventId}
        onSelectEvent={(id) => {
          handleSelectEvent(id)
          const target = displayEvents.find((e) => e.id === id)
          if (target) {
            handleJumpCoordinates(target.lat, target.lng, target.title)
          }
        }}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        minSeverity={minSeverity}
        onSelectMinSeverity={setMinSeverity}
        isOpen={isFeedOpen}
        onToggle={() => setIsFeedOpen((prev) => !prev)}
        selectedCountry={selectedCountry}
        onClearCountry={() => setSelectedCountry(null)}
      />

      {/* 4b. Sol �st: S�cak Kriz Odak �ipleri (Hotspot Quick Jump) */}
      {!selectedCountry && (
        <HotspotChips
          onSelectHotspot={handleSelectHotspot}
          activeHotspotId={activeHotspot?.id}
        />
      )}

      {/* 5. Alt Merkez: Zaman Makinesi Kayd�r�c�s� (Timeline Slider) */}
      {!secondaryEvent && (
        <TimelineSlider
          selectedRange={timeRange}
          onSelectRange={(range) => {
            setTimeRange(range)
            soundEngine.playLockBeep()
          }}
          totalFiltered={displayEvents.length}
          onExportGeoJSON={handleExportGeoJSON}
          onExportCSV={handleExportCSV}
        />
      )}

      {/* 6. SOL ALT K��E: Taktiksel Olay �nceleme Kart� (Inspector HUD) */}
      {selectedEvent && !secondaryEvent && (
        <EventDetailDrawer
          event={selectedEvent}
          onClose={() => setSelectedEventId(null)}
          onFocus={(lat, lng) => handleJumpCoordinates(lat, lng, selectedEvent.title)}
          onOpenGraph={(entityId) => handleOpenGraph(entityId)}
          onStartCorrelation={() => {
            setToast({
              id: 'select-secondary',
              title: '�kinci Hedefi Se�in',
              description: 'Jeodezik hat �ekmek i�in k�reden ikinci bir olaya t�klay�n.',
              type: 'info',
            })
          }}
        />
      )}

      {/* 6b. Alt Merkez: �ift Hedef Jeodezik Mesafe & Korelasyon Analizi */}
      {selectedEvent && secondaryEvent && (
        <CorrelationDrawer
          primaryEvent={selectedEvent}
          secondaryEvent={secondaryEvent}
          onClose={() => {
            setSelectedEventId(null)
            setSecondaryEventId(null)
          }}
        />
      )}

      {/* 7. Sa� Alt: Taktiksel K�re H�zl� Kontrolleri */}
      <QuickControls
        autoRotate={autoRotate}
        onToggleAutoRotate={() => setAutoRotate((prev) => !prev)}
        showArcs={showArcs}
        onToggleArcs={() => setShowArcs((prev) => !prev)}
        showRings={showRings}
        onToggleRings={() => setShowRings((prev) => !prev)}
        showBorders={showBorders}
        onToggleBorders={() => setShowBorders((prev) => !prev)}
        showHeatmap={showHeatmap}
        onToggleHeatmap={() => {
          setShowHeatmap((prev) => !prev)
          soundEngine.playSonarPulse()
        }}
        showTerminator={showTerminator}
        onToggleTerminator={() => {
          setShowTerminator((prev) => !prev)
          soundEngine.playSonarPulse()
        }}
        showNightLights={showNightLights}
        onToggleNightLights={() => {
          setShowNightLights((prev) => !prev)
          soundEngine.playSonarPulse()
        }}
        showSatellite={showSatellite}
        onToggleSatellite={() => {
          setShowSatellite((prev) => !prev)
          soundEngine.playSonarPulse()
        }}
        showSpaceWeather={showSpaceWeather}
        onToggleSpaceWeather={handleToggleSpaceWeather}
        showThermal={showThermal}
        onToggleThermal={handleToggleThermal}
        showCyberPanel={isCyberPanelOpen}
        onToggleCyberPanel={() => setIsCyberPanelOpen((prev) => !prev)}
        showFlights={isFlightRadarOpen || showFlights}
        onToggleFlights={() => {
          setIsFlightRadarOpen((prev) => !prev)
          setShowFlights((prev) => !prev)
          soundEngine.playSonarPulse()
        }}
        showInfrastructure={showInfrastructure}
        onToggleInfrastructure={() => {
          setShowInfrastructure((prev) => !prev)
          soundEngine.playSonarPulse()
        }}
        onOpenInfrastructure={() => {
          setIsInfrastructureOpen(true)
          soundEngine.playLockBeep()
        }}
        showFrontlines={showFrontlines}
        onToggleFrontlines={handleToggleFrontlines}
        ecoMode={ecoMode}
        onToggleEcoMode={handleToggleEcoMode}
        voiceEnabled={voiceEnabled}
        onToggleVoice={handleToggleVoice}
        isMuted={isMuted}
        onToggleAudio={handleToggleAudio}
        onResetView={handleResetView}
        onRefresh={() => {
          refresh()
          soundEngine.playSonarPulse()
          setToast({
            id: 'refresh',
            title: 'Veri Yenilendi',
            description: 'Canlı istihbarat akışı güncellendi.',
            type: 'info',
          })
        }}
        onOpenSitrep={() => {
          setIsSitrepOpen(true)
          soundEngine.playLockBeep()
        }}
        onOpenChokepoints={() => {
          setIsChokepointsOpen(true)
          soundEngine.playSonarPulse()
        }}
        isValidating={isValidating}
      />

      {/* 7b. Canl� ISS / Uydu Telemetri Bilgi Kart� */}
      {showSatellite && satellite && isSatelliteCardOpen && (
        <SatelliteCard
          satellite={satellite}
          events={mergedEvents}
          onClose={() => setIsSatelliteCardOpen(false)}
          onFocusSatellite={() => {
            setActiveHotspot({
              id: 'iss-focus',
              label: 'ISS (ZARYA) Canl� Y�r�ngesi',
              shortLabel: 'ISS',
              lat: satellite.lat,
              lng: satellite.lng,
              altitude: 1.2,
              severity: 1,
            })
            soundEngine.playSonarPulse()
          }}
          onSelectEvent={(id) => {
            handleSelectEvent(id)
            setIsSatelliteCardOpen(false)
          }}
        />
      )}

      {/* 7c. Canl� NOAA Uzay Havas� ve �yonosfer Bilgi Kart� */}
      {isSpaceWeatherCardOpen && spaceWeather && (
        <SpaceWeatherCard
          report={spaceWeather}
          onClose={() => setIsSpaceWeatherCardOpen(false)}
          onRefresh={refreshSpaceWeather}
          isValidating={isSpaceWeatherValidating}
        />
      )}

      {/* 7d. Canl� Siber Tehdit �stihbarat� Paneli (Feodo Tracker C2 Botnet) */}
      {isCyberPanelOpen && (
        <CyberThreatPanel
          report={cyberReport ?? FALLBACK_CYBER_REPORT}
          cveReport={cveReport}
          onClose={() => setIsCyberPanelOpen(false)}
          onRefresh={refreshCyberThreats}
          isValidating={isCyberValidating}
        />
      )}

      {/* 7e. Canlı ADS-B Uçuş Radarı Paneli (OpenSky Network) */}
      {isFlightRadarOpen && flightReport && (
        <FlightRadarPanel
          report={flightReport}
          theater={flightTheater}
          onTheaterChange={setFlightTheater}
          onFlightFocus={(lat, lng) => handleJumpCoordinates(lat, lng, 'ADS-B Uçak Hedefi')}
          onClose={() => setIsFlightRadarOpen(false)}
          onRefresh={refreshFlights}
          isValidating={isFlightValidating}
        />
      )}


      {/* 8. G�nl�k Kriz Brifing Paneli (SITREP) */}
      <CrisisSummaryPanel
        events={displayEvents}
        isOpen={isSitrepOpen}
        onClose={() => setIsSitrepOpen(false)}
        spaceWeather={spaceWeather}
        cyberReport={cyberReport}
      />

      {/* 8b. H�zl� Komuta ve Arama Paleti (Ctrl+K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        events={mergedEvents}
        onSelectEvent={(id) => {
          handleSelectEvent(id)
          setIsCommandPaletteOpen(false)
        }}
        onSelectHotspot={(spot) => {
          handleSelectHotspot(spot)
          setIsCommandPaletteOpen(false)
        }}
        onSelectChokepoint={(cp) => {
          handleFocusChokepoint(cp)
          setIsCommandPaletteOpen(false)
        }}
        onSelectAsset={(asset) => {
          handleFocusAsset(asset)
          setIsCommandPaletteOpen(false)
        }}
        onSelectCountry={(country) => {
          handleSelectCountry(country)
          setIsCommandPaletteOpen(false)
        }}
        onJumpCoordinates={(lat, lng) => {
          handleJumpCoordinates(lat, lng)
          setIsCommandPaletteOpen(false)
        }}
        onToggleDefcon={handleToggleDefcon}
        onResetView={handleResetView}
        onToggleTerminator={() => {
          setShowTerminator((prev) => !prev)
          soundEngine.playSonarPulse()
        }}
        onToggleNightLights={() => {
          setShowNightLights((prev) => !prev)
          soundEngine.playSonarPulse()
        }}
        onToggleSatellite={() => {
          setShowSatellite((prev) => !prev)
          soundEngine.playSonarPulse()
        }}
        onToggleSpaceWeather={handleToggleSpaceWeather}
        onToggleInfrastructure={() => {
          setShowInfrastructure((prev) => !prev)
          soundEngine.playSonarPulse()
        }}
        onToggleFrontlines={handleToggleFrontlines}
        onToggleEcoMode={handleToggleEcoMode}
        onToggleVoice={handleToggleVoice}
        onOpenSitrep={() => {
          setIsSitrepOpen(true)
          soundEngine.playLockBeep()
        }}
        onOpenChokepoints={() => {
          setIsChokepointsOpen(true)
          soundEngine.playSonarPulse()
        }}
        onOpenInfrastructure={() => {
          setIsInfrastructureOpen(true)
          soundEngine.playLockBeep()
        }}
        onOpenWatchlist={() => {
          setIsWatchlistOpen(true)
          soundEngine.playSonarPulse()
        }}
        onExportSITREP={handleExportSITREP}
        onExportConfig={handleExportConfig}
        onImportConfig={() => configFileInputRef.current?.click()}
        onExportGeoJSON={handleExportGeoJSON}
        onExportCSV={handleExportCSV}
        onToggleCyberPanel={() => setIsCyberPanelOpen((prev) => !prev)}
        onToggleFlightRadar={() => {
          setIsFlightRadarOpen((prev) => !prev)
          setShowFlights((prev) => !prev)
          soundEngine.playSonarPulse()
        }}
        onToggleThermal={handleToggleThermal}
        onOpenGraph={() => handleOpenGraph()}
      />

      {/* 8c. Stratejik Bo�azlar ve Deniz Ge�itleri Monit�r� (M) */}
      <ChokepointsPanel
        events={mergedEvents}
        isOpen={isChokepointsOpen}
        onClose={() => setIsChokepointsOpen(false)}
        onFocusChokepoint={handleFocusChokepoint}
      />

      {/* 8d. Kritik K�resel Altyap� ve N�kleer Tesisler (I) */}
      <InfrastructurePanel
        isOpen={isInfrastructureOpen}
        onClose={() => setIsInfrastructureOpen(false)}
        onFocusAsset={handleFocusAsset}
      />

      {/* 8e. B�lgesel �zleme Listesi & Geofence (W) */}
      <WatchlistModal
        isOpen={isWatchlistOpen}
        onClose={() => setIsWatchlistOpen(false)}
        events={mergedEvents}
        onSelectCountry={handleSelectCountry}
        onFocusCoordinates={handleJumpCoordinates}
      />

      {/* 8f. Palantir Gotham �izge ve Ontoloji Analizcisi (G) */}
      <GraphViewModal
        isOpen={isGraphModalOpen}
        onClose={() => {
          setIsGraphModalOpen(false)
          setGraphRootId(null)
        }}
        events={mergedEvents}
        initialRootId={graphRootId}
        onFocusCoordinates={handleJumpCoordinates}
      />

      {/* 9. Durum Bildirimi (Toast) */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* 10. Alt Durum �ubu�u (FPS Telemetrisi & G�r�n�m Modu) */}
      <StatusBar
        lastUpdated={generatedAt}
        eventCount={displayEvents.length}
        isLive={true}
        isLoading={isLoading}
        defconMode={defconMode}
        viewModeTitle={selectedCountry ? `${selectedCountry.flag} ${selectedCountry.name}` : 'KÜRESEL'}
        ecoMode={ecoMode}
      />
    </main>
  )
}

