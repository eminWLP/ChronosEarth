import type { WorldEvent, GlobeArc, EventCategory } from '@/types/event'
import sampleEvents from '@/data/sample-events.json'

// Ülke ve merkez koordinatları eşleme tablosu (GDELT'ten ülke bazlı koordinat üretimi için)
export const COUNTRY_COORDINATES: Record<string, { lat: number; lng: number }> = {
  Ukrayna: { lat: 48.3794, lng: 31.1656 },
  Rusya: { lat: 55.7558, lng: 37.6176 },
  ABD: { lat: 38.8951, lng: -77.0364 },
  Çin: { lat: 39.9042, lng: 116.4074 },
  Taiwan: { lat: 23.6978, lng: 120.9605 },
  İsrail: { lat: 31.7683, lng: 35.2137 },
  Filistin: { lat: 31.9522, lng: 35.2332 },
  İran: { lat: 35.6892, lng: 51.389 },
  Türkiye: { lat: 39.9334, lng: 32.8597 },
  Suriye: { lat: 34.8021, lng: 38.9968 },
  Lübnan: { lat: 33.8938, lng: 35.5018 },
  Yemen: { lat: 15.3694, lng: 44.191 },
  'Kuzey Kore': { lat: 39.0392, lng: 125.7625 },
  'Güney Kore': { lat: 37.5665, lng: 126.978 },
  Japonya: { lat: 35.6762, lng: 139.6503 },
  Almanya: { lat: 52.52, lng: 13.405 },
  İngiltere: { lat: 51.5074, lng: -0.1278 },
  Fransa: { lat: 48.8566, lng: 2.3522 },
  Belçika: { lat: 50.8503, lng: 4.3517 },
  Sudan: { lat: 15.5007, lng: 32.5599 },
  Myanmar: { lat: 21.9162, lng: 95.956 },
  Polonya: { lat: 52.2297, lng: 21.0122 },
  Hindistan: { lat: 28.6139, lng: 77.209 },
  Pakistan: { lat: 33.6844, lng: 73.0479 },
}

// Stratejik çatışma/diplomasi/siber yayları (Arcs)
export const STRATEGIC_ARCS: Array<{
  from: string
  to: string
  label: string
  category: EventCategory
  color: [string, string]
}> = [
  {
    from: 'Rusya',
    to: 'Ukrayna',
    label: 'Doğu Cephesi Askeri İntikali',
    category: 'conflict',
    color: ['#ef4444', '#f87171'],
  },
  {
    from: 'ABD',
    to: 'Belçika',
    label: 'NATO Brüksel Lojistik & Diplomatik Hattı',
    category: 'diplomacy',
    color: ['#3b82f6', '#60a5fa'],
  },
  {
    from: 'Çin',
    to: 'Taiwan',
    label: 'Tayvan Boğazı Deniz/Hava Baskısı',
    category: 'conflict',
    color: ['#ef4444', '#f87171'],
  },
  {
    from: 'İran',
    to: 'Yemen',
    label: 'Kızıldeniz Güvenlik Ekseni',
    category: 'conflict',
    color: ['#ef4444', '#fbbf24'],
  },
  {
    from: 'Rusya',
    to: 'Almanya',
    label: 'Kritik Enerji Altyapısı Siber Keşif Rotaları',
    category: 'cyber',
    color: ['#eab308', '#facc15'],
  },
  {
    from: 'Kuzey Kore',
    to: 'Japonya',
    label: 'Japon Denizi Balistik Füze Test Vektörü',
    category: 'conflict',
    color: ['#ef4444', '#f97316'],
  },
  {
    from: 'Türkiye',
    to: 'Suriye',
    label: 'Sınır Güvenliği ve İnsani Koridor Müzakereleri',
    category: 'diplomacy',
    color: ['#3b82f6', '#93c5fd'],
  },
]

interface GdeltArticle {
  url?: string
  title?: string
  seendate?: string
  domain?: string
  sourcecountry?: string
}

interface GdeltDocResponse {
  articles?: GdeltArticle[]
}

const GDELT_DOC_API_URL =
  'https://api.gdeltproject.org/api/v2/doc/doc?query=(conflict%20OR%20military%20OR%20diplomacy%20OR%20cyberattack)&mode=artlist&maxrecords=50&format=json'

/**
 * GDELT 2.0 API'sinden canlı haber/olayları çeker.
 * Başarısızlık durumunda otomatik zenginleştirilmiş mock/static veriyi harmanlar.
 */
export async function fetchGdeltEvents(): Promise<{
  events: WorldEvent[]
  arcs: GlobeArc[]
}> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 6000)

  let liveEvents: WorldEvent[] = []

  try {
    const response = await fetch(GDELT_DOC_API_URL, {
      signal: controller.signal,
      next: { revalidate: 180 }, // 3 dakika cache
    })

    if (response.ok) {
      const data: GdeltDocResponse = await response.json()
      if (Array.isArray(data.articles) && data.articles.length > 0) {
        liveEvents = parseGdeltArticles(data.articles)
      }
    }
  } catch (error) {
    console.warn('[GDELT] Canlı istek başarısız veya zaman aşımına uğradı, yerel doğrulanmış veritabanı kullanılıyor:', error)
  } finally {
    clearTimeout(timeoutId)
  }

  // Canlı GDELT olayları varsa YALNIZCA canlı olayları kullan — sıfır yapay süs veri.
  // Yalnızca ağ tamamen koptuğunda ve 0 canlı haber geldiğinde boş kalmamak için fallback devreye girer.
  const baseEvents: WorldEvent[] =
    liveEvents.length > 0
      ? liveEvents
      : (sampleEvents as WorldEvent[])

  // Benzersizleştir
  const uniqueEvents = deduplicateEvents(baseEvents)

  // Stratejik yayları (Arcs) oluştur
  const arcs = generateGlobeArcs()

  return { events: uniqueEvents, arcs }
}

function hashText(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

function parseGdeltArticles(articles: GdeltArticle[]): WorldEvent[] {
  const result: WorldEvent[] = []

  for (let i = 0; i < articles.length; i++) {
    const art = articles[i]
    if (!art.title) continue

    const category = detectCategoryFromText(art.title)
    const country = detectCountryFromText(art.title)
    const coords = COUNTRY_COORDINATES[country] || {
      lat: 20 + (i % 30) - 15,
      lng: 30 + (i % 60) - 30,
    }

    // Deterministik konum ve ID (Aynı haber her zaman aynı koordinatta ve aynı kimlikte kalır)
    const seed = hashText(art.url || art.title)
    const latOffset = ((seed % 100) / 100 - 0.5) * 1.0
    const lngOffset = (((seed >> 4) % 100) / 100 - 0.5) * 1.0
    const stableId = `gdelt-${seed.toString(36)}-${i}`

    result.push({
      id: stableId,
      title: art.title,
      description: `GDELT Küresel İstihbarat Ağı: ${country} odaklı güncel jeopolitik gelişme (${art.domain || 'Uluslararası Basın'}).`,
      category,
      lat: coords.lat + latOffset,
      lng: coords.lng + lngOffset,
      country,
      source: 'GDELT',
      sourceUrl: art.url,
      timestamp: art.seendate
        ? formatGdeltDate(art.seendate)
        : new Date().toISOString(),
      severity: category === 'conflict' ? 3 : category === 'cyber' ? 2 : 1,
    })
  }

  return result
}

function detectCategoryFromText(text: string): EventCategory {
  const lower = text.toLowerCase()
  if (lower.includes('cyber') || lower.includes('hack') || lower.includes('ransomware') || lower.includes('ddos') || lower.includes('malware')) {
    return 'cyber'
  }
  if (lower.includes('diplomacy') || lower.includes('summit') || lower.includes('treaty') || lower.includes('peace') || lower.includes('talks') || lower.includes('minister') || lower.includes('ambassador')) {
    return 'diplomacy'
  }
  if (lower.includes('quake') || lower.includes('flood') || lower.includes('storm') || lower.includes('fire') || lower.includes('disaster')) {
    return 'disaster'
  }
  return 'conflict'
}

function detectCountryFromText(text: string): string {
  const lower = text.toLowerCase()
  for (const [country] of Object.entries(COUNTRY_COORDINATES)) {
    if (lower.includes(country.toLowerCase())) {
      return country
    }
  }
  if (lower.includes('ukraine') || lower.includes('kyiv')) return 'Ukrayna'
  if (lower.includes('russia') || lower.includes('moscow')) return 'Rusya'
  if (lower.includes('china') || lower.includes('beijing')) return 'Çin'
  if (lower.includes('israel') || lower.includes('gaza')) return 'İsrail'
  if (lower.includes('iran') || lower.includes('tehran')) return 'İran'
  if (lower.includes('us ') || lower.includes('u.s.') || lower.includes('america')) return 'ABD'
  if (lower.includes('turkey') || lower.includes('ankara')) return 'Türkiye'
  return 'Küresel'
}

function formatGdeltDate(dateStr: string): string {
  // GDELT format: 20261114T103000Z
  try {
    const year = dateStr.slice(0, 4)
    const month = dateStr.slice(4, 6)
    const day = dateStr.slice(6, 8)
    return `${year}-${month}-${day}T00:00:00Z`
  } catch {
    return new Date().toISOString()
  }
}

function deduplicateEvents(events: WorldEvent[]): WorldEvent[] {
  const seen = new Set<string>()
  return events.filter((e) => {
    const key = `${e.title.slice(0, 25).toLowerCase()}-${Math.round(e.lat)}-${Math.round(e.lng)}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * 3D küre üzerinde ülkeler arası diplomatik, askeri ve siber yayları (Arcs) üretir
 */
export function generateGlobeArcs(): GlobeArc[] {
  const arcs: GlobeArc[] = []

  for (let i = 0; i < STRATEGIC_ARCS.length; i++) {
    const item = STRATEGIC_ARCS[i]
    const startCoord = COUNTRY_COORDINATES[item.from]
    const endCoord = COUNTRY_COORDINATES[item.to]

    if (startCoord && endCoord) {
      arcs.push({
        id: `arc-${i}`,
        startLat: startCoord.lat,
        startLng: startCoord.lng,
        endLat: endCoord.lat,
        endLng: endCoord.lng,
        color: item.color,
        label: `${item.from} ➔ ${item.to}: ${item.label}`,
        category: item.category,
        stroke: item.category === 'conflict' ? 1.4 : 1.0,
        dashLength: 0.4,
        dashGap: 0.2,
        dashAnimateTime: 2500,
      })
    }
  }

  return arcs
}
