import type { WorldEvent, GlobeRing } from '@/types/event'
import { cleanAndTranslateTitle, translateCountry } from '@/lib/utils/translator'

export interface UsgsFeature {
  id: string
  properties: {
    mag: number | null
    place: string | null
    time: number
    url: string | null
    title: string | null
    alert: string | null
    sig: number | null
  }
  geometry: {
    type: string
    coordinates: [number, number, number] // [lng, lat, depthKm]
  }
}

export interface UsgsGeoJsonResponse {
  type: string
  features: UsgsFeature[]
}

const USGS_API_URL =
  'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson'

/**
 * USGS 2.5+ günlük deprem verilerini çeker ve WorldEvent modeline dönüştürür.
 */
export async function fetchUsgsEarthquakes(): Promise<{
  events: WorldEvent[]
  rings: GlobeRing[]
}> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 8000)

  try {
    const response = await fetch(USGS_API_URL, {
      signal: controller.signal,
      next: { revalidate: 120 }, // 2 dakika cache
    })

    if (!response.ok) {
      throw new Error(`USGS HTTP Error: ${response.status} ${response.statusText}`)
    }

    const data: UsgsGeoJsonResponse = await response.json()
    const events: WorldEvent[] = []
    const rings: GlobeRing[] = []

    for (const feature of data.features || []) {
      const coords = feature.geometry?.coordinates
      if (!coords || coords.length < 2) continue

      const lng = coords[0]
      const lat = coords[1]
      const depthKm = coords[2] ?? 10
      const mag = feature.properties.mag ?? 3.0
      const place = feature.properties.place || 'Bilinmeyen Konum'
      const rawTitle = feature.properties.title || `M ${mag.toFixed(1)} Deprem - ${place}`
      const title = cleanAndTranslateTitle(rawTitle, 'disaster')
      const timeMs = feature.properties.time || Date.now()
      const rawCountry = extractCountryFromPlace(place)
      const country = translateCountry(rawCountry)

      // Şiddet derecelendirmesi
      const severity: 1 | 2 | 3 = mag >= 6.0 ? 3 : mag >= 4.5 ? 2 : 1

      const event: WorldEvent = {
        id: `usgs-${feature.id}`,
        title,
        description: `${place} bölgesinde ${depthKm.toFixed(1)} km derinlikte meydana gelen M ${mag.toFixed(1)} büyüklüğünde sismik aktivite.`,
        category: 'disaster',
        lat,
        lng,
        country,
        source: 'USGS',
        sourceUrl: feature.properties.url || undefined,
        timestamp: new Date(timeMs).toISOString(),
        severity,
        magnitude: mag,
        depthKm,
        eventRadiusKm: Math.pow(10, 0.43 * mag), // Yaklaşık hissedilme yarıçapı
      }

      events.push(event)

      // Büyüklüğü 4.5 ve üzeri depremler için 3D küre üzerinde dalga efekti (Pulsing Ring)
      if (mag >= 4.2) {
        rings.push({
          id: `ring-${feature.id}`,
          lat,
          lng,
          maxR: Math.min(mag * 1.5, 12),
          propagationSpeed: mag >= 6 ? 2.5 : 1.5,
          repeatPeriod: mag >= 6 ? 1200 : 2000,
          color: mag >= 6 ? 'rgba(239, 68, 68, 0.85)' : 'rgba(249, 115, 22, 0.75)',
        })
      }
    }

    return { events, rings }
  } finally {
    clearTimeout(timeoutId)
  }
}

/**
 * "12 km WSW of Volcano, Hawaii" veya "Japan region" metninden ülke/bölge ayıklar
 */
export function extractCountryFromPlace(place: string): string {
  if (!place) return 'Küresel'
  if (place.includes(',')) {
    const parts = place.split(',')
    return parts[parts.length - 1].trim()
  }
  if (place.includes('of ')) {
    const parts = place.split('of ')
    return parts[parts.length - 1].trim()
  }
  return place.trim()
}
