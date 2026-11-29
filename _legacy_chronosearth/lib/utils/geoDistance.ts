/**
 * ChronosEarth — Jeodezik Mesafe ve Kerteriz (Bearing) Hesaplayıcı
 * Küresel yüzey üzerinde iki koordinat arasındaki Haversine mesafesini
 * ve pusula yön açısını yüksek hassasiyetle hesaplar.
 */

const EARTH_RADIUS_KM = 6371
const KM_TO_NAUTICAL_MILES = 0.539957

export interface GeoDistanceResult {
  km: number
  nauticalMiles: number
  bearingDegrees: number
  compassDirection: string
}

const COMPASS_POINTS = [
  'K', 'KKD', 'KD', 'DKD', 'D', 'DGD', 'GD', 'GGD',
  'G', 'GGB', 'GB', 'BGB', 'B', 'BKB', 'KB', 'KKB'
]

/**
 * İki coğrafi koordinat arasındaki büyük daire mesafesini (Haversine) ve kerterizi hesaplar.
 */
export function calculateGeoDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): GeoDistanceResult {
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180

  const lat1Rad = (lat1 * Math.PI) / 180
  const lat2Rad = (lat2 * Math.PI) / 180

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1Rad) * Math.cos(lat2Rad)

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const km = Math.round(EARTH_RADIUS_KM * c)
  const nauticalMiles = Math.round(km * KM_TO_NAUTICAL_MILES)

  // Kerteriz (Bearing) hesaplaması
  const y = Math.sin(dLon) * Math.cos(lat2Rad)
  const x =
    Math.cos(lat1Rad) * Math.sin(lat2Rad) -
    Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon)
  const bearingDegrees = Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360)

  // 16 yönlü pusula çevirisi
  const compassIndex = Math.round(bearingDegrees / 22.5) % 16
  const compassDirection = COMPASS_POINTS[compassIndex]

  return {
    km,
    nauticalMiles,
    bearingDegrees,
    compassDirection,
  }
}

/**
 * Mesafeyi taktiksel okunabilir metin formatına çevirir.
 */
export function formatTacticalDistance(km: number, nm: number): string {
  return `${km.toLocaleString('tr-TR')} km (${nm.toLocaleString('tr-TR')} NM)`
}
