/**
 * Faz 21 — Ücretsiz RSS/ATOM Küresel Haber Akışı İstemcisi
 *
 * Kaynak: BBC World, Al Jazeera, AP News (hepsi ücretsiz, anahtarsız)
 * Yöntem: Next.js API Route → server-side XML parse → WorldEvent[]
 * Önbellek: 10 dakika In-Memory TTL (rate-limit koruması)
 */

import type { WorldEvent, EventCategory } from '@/types/event'
import { getCachedOrFetch } from './cache'

// ── Yapılandırma ──────────────────────────────────────────────────────────────

const CACHE_TTL_SECONDS = 600 // 10 dakika

/** RSS feed tanımları — %100 ücretsiz, anahtarsız */
const RSS_FEEDS: Array<{
  name: string
  url: string
  defaultCategory: EventCategory
  defaultSeverity: 1 | 2 | 3
}> = [
  {
    name: 'BBC World',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    defaultCategory: 'diplomacy',
    defaultSeverity: 2,
  },
  {
    name: 'Al Jazeera',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    defaultCategory: 'conflict',
    defaultSeverity: 2,
  },
  {
    name: 'AP News World',
    url: 'https://feeds.apnews.com/rss/apf-topnews',
    defaultCategory: 'diplomacy',
    defaultSeverity: 1,
  },
]

// ── Coğrafi Anahtar Kelime Eşlemesi ─────────────────────────────────────────

interface GeoMatch {
  lat: number
  lng: number
  country: string
}

/**
 * Haber başlığında ülke/şehir ismi varsa koordinat döndürür.
 * Eksik eşleşmeler için global merkez (0, 0) yerine Londra (seyahat/çeviri merkezi) kullanılır.
 */
const GEO_KEYWORDS: Array<{ keywords: string[]; geo: GeoMatch }> = [
  { keywords: ['ukraine', 'kyiv', 'zelenskyy', 'ukrainian'], geo: { lat: 48.3794, lng: 31.1656, country: 'Ukrayna' } },
  { keywords: ['russia', 'moscow', 'kremlin', 'russian', 'putin'], geo: { lat: 55.7558, lng: 37.6176, country: 'Rusya' } },
  { keywords: ['china', 'beijing', 'xi jinping', 'chinese'], geo: { lat: 39.9042, lng: 116.4074, country: 'Çin' } },
  { keywords: ['taiwan', 'taipei'], geo: { lat: 23.6978, lng: 120.9605, country: 'Tayvan' } },
  { keywords: ['israel', 'tel aviv', 'netanyahu', 'israeli'], geo: { lat: 31.7683, lng: 35.2137, country: 'İsrail' } },
  { keywords: ['gaza', 'hamas', 'palestinian', 'palestine', 'west bank'], geo: { lat: 31.4117, lng: 35.0818, country: 'Filistin' } },
  { keywords: ['iran', 'tehran', 'iranian'], geo: { lat: 35.6892, lng: 51.389, country: 'İran' } },
  { keywords: ['turkey', 'ankara', 'istanbul', 'turkish', 'erdogan'], geo: { lat: 39.9334, lng: 32.8597, country: 'Türkiye' } },
  { keywords: ['syria', 'damascus', 'syrian'], geo: { lat: 34.8021, lng: 38.9968, country: 'Suriye' } },
  { keywords: ['lebanon', 'beirut', 'hezbollah'], geo: { lat: 33.8938, lng: 35.5018, country: 'Lübnan' } },
  { keywords: ['yemen', 'houthi', 'sanaa'], geo: { lat: 15.3694, lng: 44.191, country: 'Yemen' } },
  { keywords: ['north korea', 'kim jong', 'pyongyang', 'dprk'], geo: { lat: 39.0392, lng: 125.7625, country: 'Kuzey Kore' } },
  { keywords: ['south korea', 'seoul', 'korean'], geo: { lat: 37.5665, lng: 126.978, country: 'Güney Kore' } },
  { keywords: ['japan', 'tokyo', 'japanese'], geo: { lat: 35.6762, lng: 139.6503, country: 'Japonya' } },
  { keywords: ['india', 'new delhi', 'modi', 'indian'], geo: { lat: 28.6139, lng: 77.209, country: 'Hindistan' } },
  { keywords: ['pakistan', 'islamabad', 'karachi'], geo: { lat: 33.6844, lng: 73.0479, country: 'Pakistan' } },
  { keywords: ['afghanistan', 'kabul', 'taliban'], geo: { lat: 34.5253, lng: 69.1783, country: 'Afganistan' } },
  { keywords: ['iraq', 'baghdad', 'iraqi'], geo: { lat: 33.3152, lng: 44.3661, country: 'Irak' } },
  { keywords: ['saudi arabia', 'riyadh', 'mbs', 'saudi'], geo: { lat: 24.6877, lng: 46.7219, country: 'Suudi Arabistan' } },
  { keywords: ['united states', 'washington', 'white house', 'biden', 'trump', 'pentagon'], geo: { lat: 38.8951, lng: -77.0364, country: 'ABD' } },
  { keywords: ['uk', 'britain', 'london', 'downing street', 'british'], geo: { lat: 51.5074, lng: -0.1278, country: 'İngiltere' } },
  { keywords: ['france', 'paris', 'macron', 'french'], geo: { lat: 48.8566, lng: 2.3522, country: 'Fransa' } },
  { keywords: ['germany', 'berlin', 'scholz', 'german'], geo: { lat: 52.52, lng: 13.405, country: 'Almanya' } },
  { keywords: ['eu', 'european union', 'brussels', 'nato'], geo: { lat: 50.8503, lng: 4.3517, country: 'Belçika' } },
  { keywords: ['sudan', 'khartoum', 'darfur'], geo: { lat: 15.5007, lng: 32.5599, country: 'Sudan' } },
  { keywords: ['myanmar', 'burma', 'rangoon'], geo: { lat: 21.9162, lng: 95.956, country: 'Myanmar' } },
  { keywords: ['ethiopia', 'addis ababa', 'tigray'], geo: { lat: 9.0054, lng: 38.7636, country: 'Etiyopya' } },
  { keywords: ['nigeria', 'abuja', 'lagos'], geo: { lat: 9.0765, lng: 7.3986, country: 'Nijerya' } },
  { keywords: ['somalia', 'mogadishu', 'al-shabaab'], geo: { lat: 2.0469, lng: 45.3182, country: 'Somali' } },
  { keywords: ['venezuela', 'caracas', 'maduro'], geo: { lat: 10.4806, lng: -66.9036, country: 'Venezuela' } },
  { keywords: ['brazil', 'brasilia', 'lula', 'rio'], geo: { lat: -15.7975, lng: -47.8919, country: 'Brezilya' } },
  { keywords: ['mexico', 'mexico city'], geo: { lat: 19.4326, lng: -99.1332, country: 'Meksika' } },
  { keywords: ['philippines', 'manila'], geo: { lat: 14.5995, lng: 120.9842, country: 'Filipinler' } },
  { keywords: ['indonesia', 'jakarta'], geo: { lat: -6.2088, lng: 106.8456, country: 'Endonezya' } },
  { keywords: ['australia', 'canberra', 'sydney', 'australian'], geo: { lat: -35.2809, lng: 149.1300, country: 'Avustralya' } },
  { keywords: ['canada', 'ottawa', 'trudeau', 'canadian'], geo: { lat: 45.4215, lng: -75.6919, country: 'Kanada' } },
]

/**
 * Haber başlığını/özetini analiz ederek coğrafi konum tahmini yapar.
 * Çoklu eşleşmede ilk eşleşen kullanılır (öncelik sırası önemli).
 */
function inferGeoFromText(text: string): GeoMatch {
  const lowerText = text.toLowerCase()
  for (const { keywords, geo } of GEO_KEYWORDS) {
    if (keywords.some((kw) => lowerText.includes(kw))) {
      return geo
    }
  }
  // Coğrafi eşleşme bulunamadı — Londra'yı varsayılan merkez olarak kullan
  return { lat: 51.5074, lng: -0.1278, country: 'Küresel' }
}

/**
 * Başlıktan kategori tahmin eder.
 */
function inferCategory(text: string): EventCategory {
  const lowerText = text.toLowerCase()
  const conflictKeywords = ['war', 'attack', 'missile', 'strike', 'bomb', 'kill', 'troops', 'military', 'invasion', 'hostage', 'explosion', 'drone']
  const cyberKeywords = ['hack', 'cyber', 'breach', 'ransomware', 'malware', 'espionage']
  const disasterKeywords = ['earthquake', 'flood', 'hurricane', 'wildfire', 'volcano', 'tsunami', 'storm']

  if (cyberKeywords.some((kw) => lowerText.includes(kw))) return 'cyber'
  if (conflictKeywords.some((kw) => lowerText.includes(kw))) return 'conflict'
  if (disasterKeywords.some((kw) => lowerText.includes(kw))) return 'disaster'
  return 'diplomacy'
}

/**
 * Başlıktan önem derecesi tahmin eder (1-3).
 */
function inferSeverity(text: string): 1 | 2 | 3 {
  const lowerText = text.toLowerCase()
  const highSeverity = ['war', 'invasion', 'nuclear', 'massacre', 'genocide', 'major attack', 'explosion', 'catastrophic']
  const medSeverity = ['attack', 'missile', 'bomb', 'flood', 'earthquake', 'hurricane', 'hack', 'sanctions']
  if (highSeverity.some((kw) => lowerText.includes(kw))) return 3
  if (medSeverity.some((kw) => lowerText.includes(kw))) return 2
  return 1
}

// ── XML / RSS Ayrıştırıcı ────────────────────────────────────────────────────

interface RssItem {
  title: string
  description: string
  link: string
  pubDate: string
}

/**
 * Minimal regex tabanlı RSS XML ayrıştırıcı (DOMParser sunucu tarafında yok).
 * Yalnızca <item> blokları içindeki title, description, link, pubDate alanlarını çeker.
 */
function parseRssXml(xml: string): RssItem[] {
  const items: RssItem[] = []
  // Her <item>...</item> bloğunu al
  const itemMatches = xml.match(/<item[\s>]([\s\S]*?)<\/item>/gi) ?? []

  for (const block of itemMatches) {
    const title = (block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/) ?? [])[1]?.trim() ?? ''
    const description = (block.match(/<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/) ?? [])[1]?.trim() ?? ''
    const link = (block.match(/<link>([\s\S]*?)<\/link>/) ?? [])[1]?.trim() ?? ''
    const pubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/) ?? [])[1]?.trim() ?? new Date().toUTCString()

    if (title) {
      items.push({ title, description: description.replace(/<[^>]+>/g, '').trim(), link, pubDate })
    }
  }

  return items.slice(0, 15) // Feed başına max 15 haber
}

function hashString(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i)
    hash |= 0
  }
  return Math.abs(hash)
}

// ── Tek Feed Çekimi ──────────────────────────────────────────────────────────

async function fetchSingleFeed(feed: (typeof RSS_FEEDS)[0]): Promise<WorldEvent[]> {
  const res = await fetch(feed.url, {
    headers: {
      'User-Agent': 'ChronosEarth-OSINT/1.0 (+https://chronosearth.local)',
      Accept: 'application/rss+xml, application/xml, text/xml',
    },
    signal: AbortSignal.timeout(8000),
  })

  if (!res.ok) throw new Error(`RSS fetch failed: ${res.status} ${feed.url}`)
  const xml = await res.text()
  const items = parseRssXml(xml)

  return items.map((item, i) => {
    const combinedText = `${item.title} ${item.description}`
    const geo = inferGeoFromText(combinedText)
    const category = inferCategory(combinedText)
    const severity = inferSeverity(item.title)
    const timestamp = (() => {
      try {
        return new Date(item.pubDate).toISOString()
      } catch {
        return new Date().toISOString()
      }
    })()

    // Deterministik konum ve ID (Rastgelelik yok — aynı haber her zaman aynı koordinatta kalır)
    const seed = hashString(item.link || item.title || String(i))
    const latOffset = ((seed % 100) / 100 - 0.5) * 0.4
    const lngOffset = (((seed >> 4) % 100) / 100 - 0.5) * 0.4
    const stableId = `rss-${feed.name.replace(/\s+/g, '-').toLowerCase()}-${seed.toString(36)}`

    return {
      id: stableId,
      title: item.title.slice(0, 120),
      description: item.description.slice(0, 300) || `${feed.name} haberi`,
      category,
      lat: geo.lat + latOffset,
      lng: geo.lng + lngOffset,
      country: geo.country,
      source: 'GDELT' as const, // Mevcut akış filtresiyle uyumlu; haber olayları "GDELT" sınıfında görünür
      sourceUrl: item.link || undefined,
      timestamp,
      severity,
    } satisfies WorldEvent
  })
}

// ── Ana Export: Tüm Feedleri Topla ──────────────────────────────────────────

export interface NewsRssReport {
  events: WorldEvent[]
  sourceCount: number
  fetchedAt: string
}

export const FALLBACK_NEWS_REPORT: NewsRssReport = {
  events: [],
  sourceCount: 0,
  fetchedAt: new Date().toISOString(),
}

export async function fetchNewsRssReport(): Promise<NewsRssReport> {
  return getCachedOrFetch<NewsRssReport>(
    'news-rss-aggregator',
    CACHE_TTL_SECONDS,
    async () => {
      const results = await Promise.allSettled(RSS_FEEDS.map((f) => fetchSingleFeed(f)))

      const events: WorldEvent[] = []
      let sourceCount = 0

      for (const result of results) {
        if (result.status === 'fulfilled') {
          events.push(...result.value)
          sourceCount++
        }
      }

      // Tarihe göre azalan sıralama (en yeni önce)
      events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

      return {
        events: events.slice(0, 60), // Toplam max 60 haber olayı
        sourceCount,
        fetchedAt: new Date().toISOString(),
      }
    },
    FALLBACK_NEWS_REPORT
  )
}
