/**
 * ChronosEarth — NASA FIRMS (Fire Information for Resource Management System) İstemcisi
 * %100 Açık ve Ücretsiz Kamu Kaynağı — Sıfır API Anahtarı
 * Suomi-NPP VIIRS ve MODIS uydularından 24 saatlik küresel aktif yangın ve termal anomaliler
 */

import type { WorldEvent, GlobeRing } from '@/types/event'
import { fetchWithCache } from './cache'
import { PRESET_COUNTRIES } from '@/lib/data/countries'
import { calculateGeoDistance } from '@/lib/utils/geoDistance'

const FIRMS_VIIRS_24H_CSV_URL =
  'https://firms.modaps.eosdis.nasa.gov/data/active_fire/suomi-npp-viirs-c2/csv/SUOMI_VIIRS_C2_Global_24h.csv'

const CACHE_TTL_SECONDS = 15 * 60 // 15 dakika

export interface ThermalHotspot {
  lat: number
  lng: number
  brightnessKelvin: number
  frp: number // Fire Radiative Power (Megawatt)
  confidence: string // 'l' | 'n' | 'h'
  acqDate: string
  acqTime: string
  dayNight: 'D' | 'N'
}

export interface FirmsThermalReport {
  events: WorldEvent[]
  rings: GlobeRing[]
  totalDetected: number
  maxFrp: number
  generatedAt: string
}

/**
 * En yakın ülkeyi bulmak için yardımcı fonksiyon
 */
function findNearestCountry(lat: number, lng: number): string {
  let nearestCountry = 'Global'
  let minDistance = 1500 // km

  for (const c of PRESET_COUNTRIES) {
    const d = calculateGeoDistance(lat, lng, c.lat, c.lng)
    if (d.km < minDistance) {
      minDistance = d.km
      nearestCountry = c.name
    }
  }

  return nearestCountry
}

/**
 * CSV satırlarını parse eden güvenli yardımcı
 */
export function parseFirmsCsv(csvText: string, maxItems = 150): ThermalHotspot[] {
  const lines = csvText.trim().split(/\r?\n/)
  if (lines.length < 2) return []

  const header = lines[0].split(',')
  const latIdx = header.indexOf('latitude')
  const lngIdx = header.indexOf('longitude')
  const brightIdx = header.indexOf('bright_ti4')
  const confIdx = header.indexOf('confidence')
  const dateIdx = header.indexOf('acq_date')
  const timeIdx = header.indexOf('acq_time')
  const frpIdx = header.indexOf('frp')
  const dnIdx = header.indexOf('daynight')

  if (latIdx === -1 || lngIdx === -1) return []

  const hotspots: ThermalHotspot[] = []

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue

    const cols = line.split(',')
    const lat = parseFloat(cols[latIdx])
    const lng = parseFloat(cols[lngIdx])
    const frp = frpIdx !== -1 ? parseFloat(cols[frpIdx]) || 0 : 0
    const brightnessKelvin = brightIdx !== -1 ? parseFloat(cols[brightIdx]) || 300 : 300
    const confidence = confIdx !== -1 ? cols[confIdx]?.trim().toLowerCase() : 'n'
    const acqDate = dateIdx !== -1 ? cols[dateIdx]?.trim() : new Date().toISOString().split('T')[0]
    const acqTime = timeIdx !== -1 ? cols[timeIdx]?.trim() : '0000'
    const dayNight = (dnIdx !== -1 ? cols[dnIdx]?.trim() : 'D') as 'D' | 'N'

    if (!isNaN(lat) && !isNaN(lng)) {
      hotspots.push({
        lat,
        lng,
        brightnessKelvin,
        frp,
        confidence,
        acqDate,
        acqTime,
        dayNight,
      })
    }
  }

  // En yüksek Fire Radiative Power (FRP) değerine göre sırala ve ilk N anomaliyi al
  return hotspots.sort((a, b) => b.frp - a.frp).slice(0, maxItems)
}

/**
 * Ağ çevrimdışı fallback veri seti
 */
export const FALLBACK_FIRMS_REPORT: FirmsThermalReport = {
  events: [
    {
      id: 'firms-fallback-1',
      title: 'Termal Uydu Anomalisi (FRP: 120.5 MW)',
      description: 'Yüksek yoğunluklu termal parıltı anomalisi tespit edildi. Olası endüstriyel veya askeri kinetik patlama.',
      category: 'disaster',
      lat: 48.37,
      lng: 37.8,
      country: 'Ukrayna',
      source: 'FIRMS',
      timestamp: new Date().toISOString(),
      severity: 3,
      eventRadiusKm: 25,
    },
    {
      id: 'firms-fallback-2',
      title: 'Aktif Orman Yangını Odağı (FRP: 85.2 MW)',
      description: 'Geniş çaplı yangın cephesi uydudan doğrulandı.',
      category: 'disaster',
      lat: -3.46,
      lng: -62.21,
      country: 'Brezilya',
      source: 'FIRMS',
      timestamp: new Date().toISOString(),
      severity: 2,
      eventRadiusKm: 18,
    },
  ],
  rings: [
    {
      id: 'ring-firms-fallback-1',
      lat: 48.37,
      lng: 37.8,
      maxR: 3.5,
      propagationSpeed: 2,
      repeatPeriod: 1200,
      color: 'rgba(239, 68, 68, 0.75)',
    },
  ],
  totalDetected: 2,
  maxFrp: 120.5,
  generatedAt: new Date().toISOString(),
}

/**
 * NASA FIRMS aktif termal anomali raporunu çeker ve WorldEvent / GlobeRing listesine dönüştürür
 */
export async function fetchFirmsThermalReport(maxItems = 120): Promise<FirmsThermalReport> {
  return fetchWithCache(
    'nasa-firms-suomi-viirs-24h',
    CACHE_TTL_SECONDS,
    async () => {
      const response = await fetch(FIRMS_VIIRS_24H_CSV_URL, {
        headers: { Accept: 'text/csv' },
        next: { revalidate: CACHE_TTL_SECONDS },
      })

      if (!response.ok) {
        throw new Error(`NASA FIRMS fetch failed: ${response.status}`)
      }

      const csvText = await response.text()
      const hotspots = parseFirmsCsv(csvText, maxItems)

      if (hotspots.length === 0) {
        return FALLBACK_FIRMS_REPORT
      }

      let maxFrp = 0
      const events: WorldEvent[] = []
      const rings: GlobeRing[] = []

      for (const h of hotspots) {
        if (h.frp > maxFrp) maxFrp = h.frp

        const nearestCountry = findNearestCountry(h.lat, h.lng)
        const severity: 1 | 2 | 3 = h.frp >= 80 ? 3 : h.frp >= 30 ? 2 : 1
        const eventId = `firms-${h.lat.toFixed(2)}-${h.lng.toFixed(2)}-${h.acqDate}`

        const event: WorldEvent = {
          id: eventId,
          title: `Termal Anomali (FRP: ${h.frp.toFixed(1)} MW)`,
          description: `NASA VIIRS Suomi-NPP uydusu 24S tespiti. Parlaklık: ${h.brightnessKelvin.toFixed(0)}K, Güç: ${h.frp.toFixed(1)} MW, Güvenilirlik: ${h.confidence.toUpperCase()}.`,
          category: 'disaster',
          lat: h.lat,
          lng: h.lng,
          country: nearestCountry,
          source: 'FIRMS',
          sourceUrl: 'https://firms.modaps.eosdis.nasa.gov/',
          timestamp: `${h.acqDate}T${h.acqTime.slice(0, 2).padStart(2, '0')}:${h.acqTime.slice(2, 4).padStart(2, '0')}:00Z`,
          severity,
          magnitude: h.frp,
          eventRadiusKm: Math.max(5, Math.min(50, Math.round(h.frp * 0.4))),
        }
        events.push(event)

        // Şiddetli anomaliler için alev rengi küre halkası
        if (severity >= 2) {
          rings.push({
            id: `ring-${eventId}`,
            lat: h.lat,
            lng: h.lng,
            maxR: severity === 3 ? 4.0 : 2.5,
            propagationSpeed: 1.8,
            repeatPeriod: 1500,
            color: severity === 3 ? 'rgba(239, 68, 68, 0.8)' : 'rgba(249, 115, 22, 0.7)',
          })
        }
      }

      return {
        events,
        rings,
        totalDetected: hotspots.length,
        maxFrp,
        generatedAt: new Date().toISOString(),
      }
    },
    FALLBACK_FIRMS_REPORT
  )
}
