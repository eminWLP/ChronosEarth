/**
 * Zaman damgasını Türkçe göreceli formata çevirir.
 * Örn: "5 dakika önce", "2 saat önce"
 */
export function formatRelativeTime(isoString: string): string {
  const now = Date.now()
  const then = new Date(isoString).getTime()
  const diffMs = now - then
  const diffMinutes = Math.floor(diffMs / 60_000)
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMinutes < 1) return 'Az önce'
  if (diffMinutes < 60) return `${diffMinutes} dakika önce`
  if (diffHours < 24) return `${diffHours} saat önce`
  return `${diffDays} gün önce`
}

/**
 * ISO string'i kısa tarih/saat formatına çevirir.
 * Örn: "14 Kas 2026, 11:30"
 */
export function formatDateTime(isoString: string): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoString))
}

/**
 * Koordinatları derece formatına çevirir.
 * Örn: "41.0°K, 29.0°D"
 */
export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'K' : 'G'
  const lngDir = lng >= 0 ? 'D' : 'B'
  return `${Math.abs(lat).toFixed(1)}°${latDir}, ${Math.abs(lng).toFixed(1)}°${lngDir}`
}
