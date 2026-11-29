/**
 * ChronosEarth — Uluslararası Uzay İstasyonu (ISS) & Canlı Uydu Takip İstemcisi
 * Ücretsiz açık 'wheretheiss.at' REST API'si üzerinden anlık koordinatları,
 * hızı, irtifayı ve yörünge eğimini çeker.
 */

import { fetchWithCache } from './cache'

export interface SatellitePosition {
  id: number
  name: string
  lat: number
  lng: number
  altitudeKm: number
  velocityKmh: number
  visibility: 'daylight' | 'eclipsed'
  timestamp: string
}

const ISS_API_URL = 'https://api.wheretheiss.at/v1/satellites/25544'

// Dış ağ kesintilerinde kullanılacak gerçekçi yörünge yedek verisi
const FALLBACK_ISS_POSITION: SatellitePosition = {
  id: 25544,
  name: 'ISS (ZARYA)',
  lat: 28.5,
  lng: -45.2,
  altitudeKm: 418.5,
  velocityKmh: 27580,
  visibility: 'daylight',
  timestamp: new Date().toISOString(),
}

/**
 * Canlı ISS konumunu çeker (5 saniye TTL önbellek ile)
 */
export async function fetchISSPosition(): Promise<SatellitePosition> {
  return fetchWithCache(
    'satellite-iss-position',
    5, // 5 saniye TTL
    async () => {
      const res = await fetch(ISS_API_URL, {
        headers: { Accept: 'application/json' },
        next: { revalidate: 5 },
      })

      if (!res.ok) {
        throw new Error(`ISS API yanıt vermedi: ${res.statusText}`)
      }

      const data = await res.json()

      return {
        id: data.id ?? 25544,
        name: data.name ?? 'ISS (ZARYA)',
        lat: Number(data.latitude),
        lng: Number(data.longitude),
        altitudeKm: Math.round(Number(data.altitude)),
        velocityKmh: Math.round(Number(data.velocity)),
        visibility: data.visibility === 'daylight' ? 'daylight' : 'eclipsed',
        timestamp: new Date((data.timestamp ?? Date.now() / 1000) * 1000).toISOString(),
      }
    },
    FALLBACK_ISS_POSITION
  )
}

/**
 * ISS'in mevcut eğimine (51.64°) göre küre üzerinde çizilecek yaklaşık 1 tam tur yörünge izi koordinatları
 */
export function generateOrbitalGroundTrack(currentLat: number, currentLng: number, numPoints = 90): Array<[number, number]> {
  const points: Array<[number, number]> = []
  const inclinationRad = (51.64 * Math.PI) / 180 // ISS orbital inclination ~51.6°

  for (let i = 0; i <= numPoints; i++) {
    const fraction = (i / numPoints) * 2 * Math.PI
    // Sinüzoidal zemin izi simülasyonu
    const latRad = Math.asin(Math.sin(inclinationRad) * Math.sin(fraction))
    const latDeg = (latRad * 180) / Math.PI

    // Boylam kayması (Doğuya doğru 360 derece)
    let lngDeg = currentLng + (i / numPoints) * 360 - 180
    if (lngDeg > 180) lngDeg -= 360
    if (lngDeg < -180) lngDeg += 360

    points.push([latDeg, lngDeg])
  }

  return points
}
