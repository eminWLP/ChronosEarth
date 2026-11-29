'use client'

import { useEffect, useRef, useCallback, useState, type FC } from 'react'
import type { WorldEvent, GlobeArc, GlobeRing } from '@/types/event'
import type { FlightState } from '@/types/flight'
import { DEFAULT_GLOBE_CONFIG } from '@/types/globe'
import { getCategoryColor, getSeverityMultiplier } from '@/lib/utils/categoryColors'
import { CATEGORY_LABELS } from '@/types/event'
import { getSubsolarPoint, getTerminatorCoordinates } from '@/lib/utils/sunCalc'
import { generateOrbitalGroundTrack, type SatellitePosition } from '@/lib/api/satellite'
import { STRATEGIC_INFRASTRUCTURE } from '@/lib/data/infrastructure'
import { ACTIVE_FRONTLINES } from '@/lib/data/frontlines'
import { formatRelativeTime } from '@/lib/utils/formatters'

interface GlobeCoreProps {
  events: WorldEvent[]
  arcs?: GlobeArc[]
  rings?: GlobeRing[]
  selectedEventId: string | null
  onEventSelect: (eventId: string | null) => void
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
  // ADS-B Uçuş Radarı
  flights?: FlightState[]
  showFlights?: boolean
}

interface GlobePoint {
  id: string
  lat: number
  lng: number
  color: string
  size: number
  altitude: number
  event: WorldEvent
}

export const GlobeCore: FC<GlobeCoreProps> = ({
  events,
  arcs = [],
  rings = [],
  selectedEventId,
  onEventSelect,
  showArcs = true,
  showRings = true,
  showBorders = true,
  showHeatmap = false,
  showInfrastructure = false,
  showFrontlines = false,
  ecoMode = false,
  autoRotate = true,
  showTerminator = true,
  showNightLights = true,
  focusTarget = null,
  satellite = null,
  showSatellite = true,
  onSatelliteSelect,
  onCameraChange,
  flights = [],
  showFlights = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globeInstanceRef = useRef<any>(null)
  const [countries, setCountries] = useState<object[]>([])
  const [hoverCountry, setHoverCountry] = useState<object | null>(null)
  // Güneş terminatörü koordinatları (gece/gündüz sınır çizgisi)
  const [terminatorCoords, setTerminatorCoords] = useState<Array<[number, number]>>([])
  const [subsolarPt, setSubsolarPt] = useState<{ lat: number; lng: number }>({ lat: 0, lng: 0 })

  // Ülke sınırları GeoJSON verisini yerel kaynaktan asenkron yükle (sıfır harici gecikme)
  useEffect(() => {
    let active = true
    fetch('/data/ne_110m_admin_0_countries.geojson')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.features)) {
          setCountries(data.features)
        }
      })
      .catch((err) => {
        console.warn('[GlobeCore] Ülke sınırları GeoJSON yükleme atlandı:', err)
      })
    return () => {
      active = false
    }
  }, [])

  // Güneş terminatörü hesaplayıcı - 30 saniyede bir güncelle
  useEffect(() => {
    if (!showTerminator) {
      setTerminatorCoords([])
      return
    }
    const updateSun = () => {
      const now = new Date()
      setTerminatorCoords(getTerminatorCoordinates(now, 120))
      setSubsolarPt(getSubsolarPoint(now))
    }
    updateSun()
    const interval = setInterval(updateSun, 30_000)
    return () => clearInterval(interval)
  }, [showTerminator])

  // Olayları zenginleştirilmiş 3D noktalara dönüştür
  const buildPoints = useCallback((evts: WorldEvent[]): GlobePoint[] => {
    return evts.map((evt) => {
      const mult = getSeverityMultiplier(evt.severity)
      return {
        id: evt.id,
        lat: evt.lat,
        lng: evt.lng,
        color: getCategoryColor(evt.category),
        size: DEFAULT_GLOBE_CONFIG.pointRadius * mult,
        altitude: DEFAULT_GLOBE_CONFIG.pointAltitude * (evt.severity === 3 ? 1.8 : 1.0),
        event: evt,
      }
    })
  }, [])

  useEffect(() => {
    if (!containerRef.current) return

    let mounted = true

    const initGlobe = async () => {
      const GlobeLib = (await import('globe.gl')).default

      if (!mounted || !containerRef.current) return

      const points = buildPoints(events)

      const globe = GlobeLib()
      globeInstanceRef.current = globe

      globe(containerRef.current)
        .width(containerRef.current.clientWidth)
        .height(containerRef.current.clientHeight)
        .globeImageUrl(DEFAULT_GLOBE_CONFIG.globeImageUrl)
        .backgroundImageUrl(DEFAULT_GLOBE_CONFIG.backgroundImageUrl)
        .atmosphereColor(DEFAULT_GLOBE_CONFIG.atmosphereColor)
        .atmosphereAltitude(DEFAULT_GLOBE_CONFIG.atmosphereAltitude)

        // 1. Olay Noktaları (Points Layer)
        .pointsData(points)
        .pointLat('lat')
        .pointLng('lng')
        .pointColor('color')
        .pointRadius('size')
        .pointAltitude('altitude')
        .pointResolution(DEFAULT_GLOBE_CONFIG.pointResolution)
        .pointsMerge(false)

        // 2. Ülke Sınırları Poligon Katmanı (Polygons Layer)
        .polygonsData(showBorders ? countries : [])
        .polygonAltitude(0.006)
        .polygonCapColor((feat: object) =>
          feat === hoverCountry ? 'rgba(56, 189, 248, 0.2)' : 'rgba(15, 23, 42, 0.35)'
        )
        .polygonSideColor(() => 'rgba(0, 0, 0, 0.15)')
        .polygonStrokeColor(() => 'rgba(56, 189, 248, 0.35)')
        .onPolygonHover((feat: object | null) => {
          setHoverCountry(feat)
          if (containerRef.current) {
            containerRef.current.style.cursor = feat ? 'pointer' : 'default'
          }
        })

        // 3. 3D Altıgen Kriz Isı Haritası (HexBin Heatmap Layer)
        .hexBinPointsData(showHeatmap ? events : [])
        .hexBinPointLat('lat')
        .hexBinPointLng('lng')
        .hexBinPointWeight((d: object) => (d as WorldEvent).severity)
        .hexAltitude((d: { sumWeight: number }) => Math.min(d.sumWeight * 0.02, 0.25))
        .hexTopColor((d: { sumWeight: number }) =>
          d.sumWeight > 4 ? 'rgba(239, 68, 68, 0.85)' : 'rgba(234, 179, 8, 0.75)'
        )
        .hexSideColor((d: { sumWeight: number }) =>
          d.sumWeight > 4 ? 'rgba(239, 68, 68, 0.35)' : 'rgba(234, 179, 8, 0.25)'
        )
        .hexBinResolution(4)
        .hexMargin(0.15)

        // 4. Hareketli Jeopolitik / Siber Yaylar (Arcs Layer)
        .arcsData(showArcs ? arcs : [])
        .arcStartLat('startLat')
        .arcStartLng('startLng')
        .arcEndLat('endLat')
        .arcEndLng('endLng')
        .arcColor('color')
        .arcStroke('stroke')
        .arcDashLength(0.4)
        .arcDashGap(0.2)
        .arcDashAnimateTime(2200)
        .arcLabel((d: object) => {
          const arc = d as GlobeArc
          return `
            <div style="
              background: rgba(10, 15, 29, 0.95);
              border: 1px solid rgba(59, 130, 246, 0.4);
              border-radius: 6px;
              padding: 6px 10px;
              font-family: system-ui, sans-serif;
              font-size: 11px;
              color: #93c5fd;
              box-shadow: 0 4px 12px rgba(0,0,0,0.5);
            ">
              <span style="font-weight: 600;">[VEKTÖR] ${arc.label}</span>
            </div>
          `
        })

        // 5. Titreşen Dalgalar (Pulsing Rings Layer)
        .ringsData(showRings ? rings : [])
        .ringLat('lat')
        .ringLng('lng')
        .ringColor('color')
        .ringMaxRadius('maxR')
        .ringPropagationSpeed('propagationSpeed')
        .ringRepeatPeriod('repeatPeriod')

        // 5b. Dinamik Yollar (Paths: Güneş Terminatörü & Uydu Yörüngesi)
        .pathsData([])
        .pathPoints((d: object) => (d as { points: Array<[number, number]> }).points)
        .pathPointLat((p: object) => (p as [number, number])[0])
        .pathPointLng((p: object) => (p as [number, number])[1])
        .pathColor((d: object) => (d as { color: string }).color)
        .pathStroke((d: object) => (d as { stroke: number }).stroke || 1.8)
        .pathDashLength(0.05)
        .pathDashGap(0.015)
        .pathDashAnimateTime(6000)
        .pathLabel((d: object) => (d as { label?: string }).label || '')

        // 5c. Canlı Uydu Etiketi (Labels Layer)
        .labelsData([])
        .labelLat('lat')
        .labelLng('lng')
        .labelText('text')
        .labelColor('color')
        .labelSize('size')
        .labelAltitude('altitude')
        .labelResolution(2)
        .onLabelClick(() => {
          if (onSatelliteSelect) onSatelliteSelect()
        })

        // 6. Nokta Zengin Taktiksel HUD Tooltip
        .pointLabel((d: object) => {
          const point = d as GlobePoint
          const evt = point.event
          const severityText = evt.severity === 3 ? 'KRİTİK TEHDİT' : evt.severity === 2 ? 'ÖNEMLİ' : 'BİLGİ'
          const severityColor = evt.severity === 3 ? '#ef4444' : evt.severity === 2 ? '#eab308' : '#38bdf8'

          // Zaman tazeliği hesapla
          const ageMs = Date.now() - new Date(evt.timestamp).getTime()
          const ageMin = ageMs / 60_000
          const relativeTime = formatRelativeTime(evt.timestamp)
          let freshColor = '#64748b'
          let freshLabel = relativeTime
          if (ageMin < 15) {
            freshColor = '#4ade80'
            freshLabel = `<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#4ade80;margin-right:4px;"></span>${relativeTime}`
          } else if (ageMin < 60) {
            freshColor = '#60a5fa'
            freshLabel = `<span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#60a5fa;margin-right:4px;"></span>${relativeTime}`
          } else {
            freshColor = '#94a3b8'
            freshLabel = relativeTime
          }

          const catBadge = `<span style="display:inline-block;padding:1px 6px;border-radius:3px;font-size:9px;font-weight:700;font-family:monospace;background:${point.color}20;color:${point.color};border:1px solid ${point.color}50;">${CATEGORY_LABELS[evt.category].toUpperCase()}</span>`

          return `
            <div style="
              background: rgba(8, 12, 22, 0.96);
              border: 1px solid rgba(255, 255, 255, 0.15);
              border-top: 3px solid ${point.color};
              border-radius: 10px;
              padding: 10px 14px;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              max-width: 300px;
              box-shadow: 0 12px 36px rgba(0,0,0,0.8), 0 0 15px ${point.color}33;
              pointer-events: none;
            ">
              <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                <div style="display: flex; align-items: center; gap: 5px;">
                  ${catBadge}
                </div>
                <span style="
                  font-size: 9px;
                  font-weight: 700;
                  padding: 2px 7px;
                  border-radius: 4px;
                  background: rgba(255,255,255,0.06);
                  border: 1px solid ${severityColor}44;
                  color: ${severityColor};
                ">${severityText}</span>
              </div>
              <div style="
                font-size: 12px;
                font-weight: 600;
                color: #f9fafb;
                line-height: 1.4;
                margin-bottom: 6px;
              ">${evt.title}</div>
              <div style="
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-size: 10px;
                color: #94a3b8;
                padding-top: 6px;
                border-top: 1px solid rgba(255,255,255,0.08);
                margin-bottom: 4px;
              ">
                <span>${evt.country} (${evt.lat.toFixed(1)}°, ${evt.lng.toFixed(1)}°)</span>
                <span style="color: #60a5fa; font-weight: 500;">[${evt.source === 'CYBER' ? 'Abuse.ch Feodo' : evt.source}]</span>
              </div>
              <div style="font-size: 10px; font-weight: 600; color: ${freshColor};">${freshLabel}</div>
              <div style="margin-top: 5px; font-size: 9px; color: #64748b; text-align: center;">
                Tıkla: Detaylı Rapor &amp; İkinci Hedefle Mesafe Ölçümü
              </div>
            </div>
          `
        })

        // Tıklama ve Hover
        .onPointClick((point: object) => {
          const p = point as GlobePoint
          onEventSelect(p.id === selectedEventId ? null : p.id)
        })
        .onPointHover((point: object | null) => {
          if (containerRef.current) {
            containerRef.current.style.cursor = point ? 'pointer' : 'default'
          }
        })

      // Pixel ratio cap - FPS ve GPU koruması
      const renderer = globe.renderer()
      if (renderer) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      }

      // Başlangıç kamera açısı: 25°K, 20°D
      globe.pointOfView({ lat: 25, lng: 20, altitude: 2.2 }, 1000)

      // Otomatik dönüş ve damping
      const controls = globe.controls()
      if (controls) {
        controls.autoRotate = autoRotate
        controls.autoRotateSpeed = 0.35
        controls.enableDamping = true
        controls.dampingFactor = 0.08

        controls.addEventListener('change', () => {
          if (globeInstanceRef.current && onCameraChange) {
            const pov = globeInstanceRef.current.pointOfView()
            if (pov) {
              onCameraChange({ lat: pov.lat, lng: pov.lng, altitude: pov.altitude })
            }
          }
        })
      }
    }

    initGlobe().catch(console.error)

    const resizeObserver = new ResizeObserver(() => {
      if (globeInstanceRef.current && containerRef.current) {
        globeInstanceRef.current
          .width(containerRef.current.clientWidth)
          .height(containerRef.current.clientHeight)
      }
    })

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current)
    }

    // WebGL ve Three.js Bellek Temizleme Rutini
    return () => {
      mounted = false
      resizeObserver.disconnect()
      if (globeInstanceRef.current) {
        try {
          const renderer = globeInstanceRef.current.renderer()
          const scene = globeInstanceRef.current.scene()

          if (scene) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            scene.traverse((obj: any) => {
              if (obj.geometry) obj.geometry.dispose()
              if (obj.material) {
                if (Array.isArray(obj.material)) {
                  obj.material.forEach((mat: { dispose: () => void }) => mat.dispose())
                } else {
                  obj.material.dispose()
                }
              }
            })
            scene.clear()
          }

          if (renderer) {
            renderer.dispose()
            renderer.forceContextLoss()
          }
        } catch {
          // Sessizce geç
        }
        globeInstanceRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Noktaları güncelle
  useEffect(() => {
    if (!globeInstanceRef.current) return
    const points = buildPoints(events)
    globeInstanceRef.current.pointsData(points)
  }, [events, buildPoints])

  // Poligonları (ülke sınırları) güncelle
  useEffect(() => {
    if (!globeInstanceRef.current) return
    globeInstanceRef.current.polygonsData(showBorders ? countries : [])
  }, [countries, showBorders])

  // 3D Isı Haritası (HexBin) güncelle
  useEffect(() => {
    if (!globeInstanceRef.current) return
    globeInstanceRef.current.hexBinPointsData(showHeatmap ? events : [])
  }, [events, showHeatmap])

  // Yaylar (Arcs)
  useEffect(() => {
    if (!globeInstanceRef.current) return
    globeInstanceRef.current.arcsData(showArcs ? arcs : [])
  }, [arcs, showArcs])

  // Dalgalar (Rings) + Güneş Odak Noktası + Canlı Uydu Radarı
  useEffect(() => {
    if (!globeInstanceRef.current) return
    const activeRings: GlobeRing[] = showRings ? [...rings] : []
    if (showTerminator && subsolarPt) {
      activeRings.push({
        id: 'subsolar-point',
        lat: subsolarPt.lat,
        lng: subsolarPt.lng,
        color: 'rgba(250, 204, 21, 0.7)',
        maxR: 9,
        propagationSpeed: 0.9,
        repeatPeriod: 2500,
      })
    }
    if (showSatellite && satellite) {
      activeRings.push({
        id: 'satellite-radar-ring',
        lat: satellite.lat,
        lng: satellite.lng,
        color: 'rgba(52, 211, 153, 0.85)',
        maxR: 7,
        propagationSpeed: 1.2,
        repeatPeriod: 1500,
      })
    }
    if (showInfrastructure) {
      STRATEGIC_INFRASTRUCTURE.forEach((asset) => {
        activeRings.push({
          id: `infra-${asset.id}`,
          lat: asset.lat,
          lng: asset.lng,
          color:
            asset.type === 'nuclear'
              ? 'rgba(168, 85, 247, 0.8)'
              : asset.type === 'submarine_cable'
              ? 'rgba(6, 182, 212, 0.8)'
              : 'rgba(59, 130, 246, 0.8)',
          maxR: 4,
          propagationSpeed: 0.6,
          repeatPeriod: 2600,
        })
      })
    }
    globeInstanceRef.current.ringsData(activeRings)
  }, [rings, showRings, showTerminator, subsolarPt, showSatellite, satellite, showInfrastructure])

  // Dinamik Yollar (Paths: Güneş Terminatör Hattı & Canlı ISS Yörünge İzi)
  useEffect(() => {
    if (!globeInstanceRef.current) return
    const paths: Array<{
      id: string
      points: Array<[number, number]>
      color: string
      stroke: number
      label?: string
    }> = []

    if (showTerminator && terminatorCoords.length > 0) {
      paths.push({
        id: 'terminator-path',
        points: terminatorCoords,
        color: 'rgba(251, 191, 36, 0.75)',
        stroke: 2.0,
        label: 'Güneş Terminatörü (Gece / Gündüz Sınırı)',
      })
    }

    if (showSatellite && satellite) {
      const track = generateOrbitalGroundTrack(satellite.lat, satellite.lng, 90)
      paths.push({
        id: 'iss-orbit-path',
        points: track,
        color: 'rgba(52, 211, 153, 0.65)',
        stroke: 1.4,
        label: 'ISS Yörünge Zemin İzi (~418 km İrtifa)',
      })
    }

    if (showFrontlines) {
      ACTIVE_FRONTLINES.forEach((fl) => {
        paths.push({
          id: `fl-${fl.id}`,
          points: fl.points,
          color: fl.color,
          stroke: fl.strokeWidth,
          label: `[CEPHE] ${fl.name} (${fl.status})\n${fl.description}`,
        })
      })
    }

    globeInstanceRef.current.pathsData(paths)
  }, [terminatorCoords, showTerminator, showSatellite, satellite, showFrontlines])

  // Canlı Uydu Etiketi (Labels)
  useEffect(() => {
    if (!globeInstanceRef.current) return
    const labels =
      showSatellite && satellite
        ? [
            {
              lat: satellite.lat,
              lng: satellite.lng,
              text: 'ISS (ZARYA)',
              color: '#34d399',
              size: 1.1,
              altitude: 0.08,
            },
          ]
        : []
    globeInstanceRef.current.labelsData(labels)
  }, [showSatellite, satellite])

  // ADS-B Uçuş Radarı Noktaları — Mevcut pointsData katmanına değil,
  // ayrı bir customLayerData olarak eklemek yerine labelsData'yı genişletiyoruz.
  // Uçaklar küçük üçgen label olarak gösterilir (3B konfigürasyon için optimal).
  useEffect(() => {
    if (!globeInstanceRef.current) return

    const issLabel = showSatellite && satellite
      ? [{
          lat: satellite.lat,
          lng: satellite.lng,
          text: 'ISS (ZARYA)',
          color: '#34d399',
          size: 1.1,
          altitude: 0.08,
        }]
      : []

    const flightLabels = showFlights
      ? flights.map((f) => ({
          lat: f.lat,
          lng: f.lng,
          text: f.isEmergency ? `⚡ ${f.callsign}` : f.callsign,
          color: f.isEmergency ? '#ef4444' : '#38bdf8',
          size: f.isEmergency ? 0.65 : 0.45,
          altitude: Math.max(0.01, f.altitudeMeters / 1_000_000),
        }))
      : []

    globeInstanceRef.current.labelsData([...issLabel, ...flightLabels])
  }, [showSatellite, satellite, showFlights, flights])

  // Gece Şehir Işıkları / Karanlık Taktiksel Harita Dokusu
  useEffect(() => {
    if (!globeInstanceRef.current) return
    const targetUrl = showNightLights
      ? 'https://unpkg.com/three-globe/example/img/earth-night.jpg'
      : DEFAULT_GLOBE_CONFIG.globeImageUrl
    globeInstanceRef.current.globeImageUrl(targetUrl)
  }, [showNightLights])

  // Auto rotate kontrolü
  useEffect(() => {
    if (!globeInstanceRef.current) return
    const controls = globeInstanceRef.current.controls()
    if (controls) {
      controls.autoRotate = autoRotate && !selectedEventId
      controls.autoRotateSpeed = ecoMode ? 0.18 : 0.35
    }
  }, [autoRotate, selectedEventId, ecoMode])

  // Tek Bilgisayar Optimizasyonu (Eco Modu & Arka Plan Sekme GPU Koruması)
  useEffect(() => {
    if (!globeInstanceRef.current) return
    const renderer = globeInstanceRef.current.renderer()
    if (renderer) {
      const targetRatio = ecoMode ? 1.0 : Math.min(window.devicePixelRatio, 2)
      renderer.setPixelRatio(targetRatio)
    }

    // Sekme gizlendiğinde (başka uygulamaya geçildiğinde) GPU render döngüsünü dondur
    const handleVisibilityChange = () => {
      const controls = globeInstanceRef.current?.controls()
      if (controls) {
        if (document.hidden) {
          controls.autoRotate = false
        } else {
          controls.autoRotate = autoRotate && !selectedEventId
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [ecoMode, autoRotate, selectedEventId])

  // Seçili olaya kamera odaklanması
  useEffect(() => {
    if (!globeInstanceRef.current || !selectedEventId) return
    const selectedEvent = events.find((e) => e.id === selectedEventId)
    if (!selectedEvent) return

    globeInstanceRef.current.pointOfView(
      { lat: selectedEvent.lat, lng: selectedEvent.lng, altitude: 1.4 },
      1000
    )
  }, [selectedEventId, events])

  // Sıcak Kriz Bölgesine (Hotspot) kamera uçuşu
  useEffect(() => {
    if (!globeInstanceRef.current || !focusTarget) return
    globeInstanceRef.current.pointOfView(
      { lat: focusTarget.lat, lng: focusTarget.lng, altitude: focusTarget.altitude },
      1200
    )
  }, [focusTarget])

  return (
    <div
      ref={containerRef}
      className="globe-wrapper"
      role="img"
      aria-label="ChronosEarth 3D Küresel Olay Haritası"
    />
  )
}
