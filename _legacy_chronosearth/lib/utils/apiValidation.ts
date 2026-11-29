/**
 * API Girdi Doğrulama Yardımcıları
 * Tüm API route'larında kullanılır — query param injection ve tip güvenliği.
 */

/** Sayı aralığı doğrulayıcı */
export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value)
  if (!isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

/** String uzunluğu ve karakterleri doğrulayan temizleyici */
export function sanitizeString(value: unknown, maxLength = 100): string {
  if (typeof value !== 'string') return ''
  // Sadece alfasayısal, tire, alt çizgi, nokta, virgül, boşluk
  return value.replace(/[^a-zA-Z0-9\-_.,\s]/g, '').slice(0, maxLength).trim()
}

/** Enum değer doğrulayıcı */
export function validateEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
    return value as T
  }
  return fallback
}

/** Basit origin kontrolü (SSRF koruması için) */
const ALLOWED_UPSTREAM_HOSTS = new Set([
  'api.gdeltproject.org',
  'earthquake.usgs.gov',
  'eonet.gsfc.nasa.gov',
  'feodotracker.abuse.ch',
  'services.swpc.noaa.gov',
  'api.wheretheiss.at',
  'feeds.bbci.co.uk',
  'www.aljazeera.com',
  'feeds.apnews.com',
  'firms.modaps.eosdis.nasa.gov',
  'cve.circl.lu',
  'opensky-network.org',
  'unpkg.com',
])

export function isAllowedUpstreamUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && ALLOWED_UPSTREAM_HOSTS.has(parsed.hostname)
  } catch {
    return false
  }
}

/** JSON response boyutunu sınırla (ReDoS / büyük payload koruması) */
export const MAX_RESPONSE_BYTES = 5 * 1024 * 1024 // 5 MB

export async function fetchWithSizeLimit(
  url: string,
  options?: RequestInit
): Promise<string> {
  const res = await fetch(url, options)
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`)

  const contentLength = res.headers.get('content-length')
  if (contentLength && parseInt(contentLength) > MAX_RESPONSE_BYTES) {
    throw new Error(`Response too large from ${url}: ${contentLength} bytes`)
  }

  const text = await res.text()
  if (text.length > MAX_RESPONSE_BYTES) {
    throw new Error(`Response body too large from ${url}`)
  }

  return text
}
