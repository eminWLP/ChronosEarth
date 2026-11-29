import type { WorldEvent, GlobeRing } from '@/types/event'
import { cleanAndTranslateTitle } from '@/lib/utils/translator'

export interface EonetCategory {
  id: string
  title: string
}

export interface EonetGeometry {
  magnitudeValue: number | null
  magnitudeUnit: string | null
  date: string
  type: string
  coordinates: [number, number] | [number, number, number] // [lng, lat]
}

export interface EonetEvent {
  id: string
  title: string
  description: string | null
  link: string | null
  closed: string | null
  categories: EonetCategory[]
  sources: Array<{ id: string; url: string }>
  geometry: EonetGeometry[]
}

export interface EonetResponse {
  title: string
  description: string
  link: string
  events: EonetEvent[]
}

const EONET_API_URL = 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=14'

/**
 * NASA EONET açık doğal afet verilerini çeker
 */
export async function fetchNasaDisasters(): Promise<{
  events: WorldEvent[]
  rings: GlobeRing[]
}> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 8000)

  try {
    const response = await fetch(EONET_API_URL, {
      signal: controller.signal,
      next: { revalidate: 300 }, // 5 dakika cache
    })

    if (!response.ok) {
      throw new Error(`NASA EONET HTTP Error: ${response.status} ${response.statusText}`)
    }

    const data: EonetResponse = await response.json()
    const events: WorldEvent[] = []
    const rings: GlobeRing[] = []

    for (const item of data.events || []) {
      // En güncel koordinatı al (geometriler kronolojiktir)
      const latestGeom = item.geometry?.[item.geometry.length - 1]
      if (!latestGeom || !latestGeom.coordinates || latestGeom.coordinates.length < 2) {
        continue
      }

      const lng = latestGeom.coordinates[0]
      const lat = latestGeom.coordinates[1]

      const categoryTitle = item.categories?.[0]?.title || 'Doğal Afet'
      const isSevere =
        categoryTitle.toLowerCase().includes('volcano') ||
        categoryTitle.toLowerCase().includes('severe') ||
        categoryTitle.toLowerCase().includes('cyclone')

      const severity: 1 | 2 | 3 = isSevere ? 3 : 2
      const sourceUrl = item.sources?.[0]?.url || item.link || undefined

      const event: WorldEvent = {
        id: `nasa-${item.id}`,
        title: cleanAndTranslateTitle(item.title, 'disaster'),
        description: `NASA EONET tarafından tespit edilen ${categoryTitle} aktivitesi.`,
        category: 'disaster',
        lat,
        lng,
        country: 'Küresel Gözlem',
        source: 'NASA_EONET',
        sourceUrl,
        timestamp: latestGeom.date || new Date().toISOString(),
        severity,
        magnitude: latestGeom.magnitudeValue ?? undefined,
      }

      events.push(event)

      // Önemli volkan ve siklonlar için dalga efekti
      if (isSevere) {
        rings.push({
          id: `ring-nasa-${item.id}`,
          lat,
          lng,
          maxR: 9,
          propagationSpeed: 1.8,
          repeatPeriod: 1800,
          color: 'rgba(249, 115, 22, 0.8)',
        })
      }
    }

    return { events, rings }
  } finally {
    clearTimeout(timeoutId)
  }
}
