/**
 * ChronosEarth — NOAA SWPC Canlı Uzay Havası ve İyonosfer İstemcisi
 * %100 Açık, anahtarsız ve ücretsiz ABD Ulusal Okyanus ve Atmosfer İdaresi (NOAA) verisidir.
 * Jeomanyetik fırtınaları (Kp-Index), GPS/uydu sinyal bozulmalarını ve güneş radyasyonunu izler.
 */

import { memoryCache } from '@/lib/api/cache'

export interface SpaceWeatherReport {
  kpIndex: number
  estimatedKp: number
  stormLevel: 'G0 - SAKİN' | 'G1 - KÜÇÜK' | 'G2 - ORTA' | 'G3 - GÜÇLÜ' | 'G4 - ŞİDDETLİ' | 'G5 - AŞIRI'
  stormColor: string
  gpsImpact: 'NORMAL' | 'HAFİF BOZULMA' | 'YÜKSEK HATA RİSKİ' | 'KRİTİK KESİNTİ'
  radioBlackout: 'YOK' | 'DÜŞÜK' | 'ORTA' | 'YÜKSEK'
  observedAt: string
  auroraVisibilityLat: number // Kutup ışıklarının inebileceği manyetik enlem
}

interface NOAAKpEntry {
  time_tag: string
  kp_index: number
  estimated_kp: number
  kp: string
}

const CACHE_KEY = 'noaa-swpc-planetary-kp'
const CACHE_TTL_SECONDS = 300 // 5 dakika önbellek

const FALLBACK_REPORT: SpaceWeatherReport = {
  kpIndex: 1.67,
  estimatedKp: 1.67,
  stormLevel: 'G0 - SAKİN',
  stormColor: '#10b981',
  gpsImpact: 'NORMAL',
  radioBlackout: 'YOK',
  observedAt: new Date().toISOString(),
  auroraVisibilityLat: 66,
}

function calculateStormLevel(kp: number): {
  level: SpaceWeatherReport['stormLevel']
  color: string
  gps: SpaceWeatherReport['gpsImpact']
  radio: SpaceWeatherReport['radioBlackout']
  auroraLat: number
} {
  if (kp >= 9) {
    return { level: 'G5 - AŞIRI', color: '#dc2626', gps: 'KRİTİK KESİNTİ', radio: 'YÜKSEK', auroraLat: 40 }
  }
  if (kp >= 8) {
    return { level: 'G4 - ŞİDDETLİ', color: '#ea580c', gps: 'KRİTİK KESİNTİ', radio: 'YÜKSEK', auroraLat: 45 }
  }
  if (kp >= 7) {
    return { level: 'G3 - GÜÇLÜ', color: '#f97316', gps: 'YÜKSEK HATA RİSKİ', radio: 'ORTA', auroraLat: 50 }
  }
  if (kp >= 6) {
    return { level: 'G2 - ORTA', color: '#eab308', gps: 'HAFİF BOZULMA', radio: 'DÜŞÜK', auroraLat: 55 }
  }
  if (kp >= 5) {
    return { level: 'G1 - KÜÇÜK', color: '#eab308', gps: 'HAFİF BOZULMA', radio: 'DÜŞÜK', auroraLat: 60 }
  }
  return { level: 'G0 - SAKİN', color: '#10b981', gps: 'NORMAL', radio: 'YOK', auroraLat: 66 }
}

export async function fetchSpaceWeather(): Promise<SpaceWeatherReport> {
  return memoryCache.getOrFetch(
    CACHE_KEY,
    CACHE_TTL_SECONDS,
    async () => {
      const res = await fetch('https://services.swpc.noaa.gov/json/planetary_k_index_1m.json', {
        headers: { 'User-Agent': 'ChronosEarth-OSINT-Monitor' },
      })

      if (!res.ok) {
        throw new Error(`NOAA SWPC HTTP error: ${res.status}`)
      }

      const data = (await res.json()) as NOAAKpEntry[]
      if (!Array.isArray(data) || data.length === 0) {
        return FALLBACK_REPORT
      }

      const latest = data[data.length - 1]
      const kp = typeof latest.kp_index === 'number' ? latest.kp_index : Number(latest.estimated_kp || 1)
      const { level, color, gps, radio, auroraLat } = calculateStormLevel(kp)

      return {
        kpIndex: kp,
        estimatedKp: Number(latest.estimated_kp || kp),
        stormLevel: level,
        stormColor: color,
        gpsImpact: gps,
        radioBlackout: radio,
        observedAt: latest.time_tag || new Date().toISOString(),
        auroraVisibilityLat: auroraLat,
      }
    },
    FALLBACK_REPORT
  )
}
