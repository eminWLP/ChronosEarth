/**
 * OpenSky Network ADS-B Canlı Uçuş ve Hava Radarı İstemcisi
 * %100 Ücretsiz, Kamuya Açık ve API Anahtarsız
 *
 * Kaynak: https://opensky-network.org/api/states/all
 * Kapsam: Stratejik kriz koridorları (Orta Doğu, Doğu Avrupa, Tayvan Boğazı) üzerindeki
 * sivil, kargo ve gözlem uçaklarının canlı ADS-B transponder telemetrisi.
 */

import { getCachedOrFetch } from './cache'
import type { FlightRadarReport, FlightState } from '@/types/flight'

const OPENSKY_BASE_URL = 'https://opensky-network.org/api/states/all'
const CACHE_KEY = 'opensky-adsb-strategic-flights'
const CACHE_TTL_SECONDS = 60 // 60 saniye önbellek

/** Stratejik Kriz Tiyatroları Bounding Box Koordinatları */
export const STRATEGIC_BOUNDING_BOXES = {
  middle_east: { lamin: 12, lomin: 32, lamax: 38, lomax: 62 },
  eastern_europe: { lamin: 42, lomin: 22, lamax: 58, lomax: 42 },
  taiwan_strait: { lamin: 18, lomin: 115, lamax: 28, lomax: 125 },
} as const

export type StrategicTheater = keyof typeof STRATEGIC_BOUNDING_BOXES

/** Deterministik Acil Durum Squawk Kodları Kontrolü */
export function isEmergencySquawk(squawk: string | null): boolean {
  if (!squawk) return false
  const trimmed = squawk.trim()
  return trimmed === '7700' || trimmed === '7600' || trimmed === '7500'
}

/** OpenSky Tuple Eleman Türü */
type OpenSkyStateTuple = [
  string, // 0: icao24
  string | null, // 1: callsign
  string, // 2: origin_country
  number | null, // 3: time_position
  number, // 4: last_contact
  number | null, // 5: longitude
  number | null, // 6: latitude
  number | null, // 7: baro_altitude (meters)
  boolean, // 8: on_ground
  number | null, // 9: velocity (m/s)
  number | null, // 10: true_track (degrees)
  number | null, // 11: vertical_rate (m/s)
  number[] | null, // 12: sensors
  number | null, // 13: geo_altitude
  string | null, // 14: squawk
  boolean, // 15: spi
  number // 16: position_source
]

/**
 * OpenSky raw tuple dizisini FlightState nesnesine dönüştürür.
 */
export function parseFlightState(
  tuple: OpenSkyStateTuple,
  region: FlightState['region'] = 'global'
): FlightState | null {
  const [
    icao24,
    rawCallsign,
    country,
    ,
    lastContact,
    lon,
    lat,
    baroAlt,
    onGround,
    rawVelocity,
    track,
    verticalRate,
    ,
    ,
    rawSquawk,
  ] = tuple

  // Koordinatları olmayan veya yerde park halinde olan uçakları hariç tut
  if (lat == null || lon == null || onGround) {
    return null
  }

  const callsign = (rawCallsign || '').trim() || icao24.toUpperCase()
  const squawk = (rawSquawk || '').trim() || null
  const altMeters = Math.max(0, Math.round(baroAlt ?? 0))
  const altFeet = Math.round(altMeters * 3.28084)
  const velMs = Math.max(0, rawVelocity ?? 0)
  const velocityKmh = Math.round(velMs * 3.6)
  const velocityKnots = Math.round(velMs * 1.94384)
  const heading = Math.round(((track ?? 0) % 360 + 360) % 360)

  return {
    icao24: icao24.toLowerCase(),
    callsign,
    country: country || 'Bilinmiyor',
    lat: Number(lat.toFixed(4)),
    lng: Number(lon.toFixed(4)),
    altitudeMeters: altMeters,
    altitudeFeet: altFeet,
    velocityKmh,
    velocityKnots,
    heading,
    verticalRateMs: Number((verticalRate ?? 0).toFixed(1)),
    squawk,
    isEmergency: isEmergencySquawk(squawk),
    onGround: false,
    lastContact,
    region,
  }
}

/** Güvenli Fallback Veri Seti (Ağ Kesintisi ve Rate Limit Koruması) */
export const FALLBACK_FLIGHTS: FlightState[] = [
  {
    icao24: '4b1812',
    callsign: 'THY688',
    country: 'Turkey',
    lat: 36.884,
    lng: 30.705,
    altitudeMeters: 10668,
    altitudeFeet: 35000,
    velocityKmh: 840,
    velocityKnots: 453,
    heading: 145,
    verticalRateMs: 0,
    squawk: '2145',
    isEmergency: false,
    onGround: false,
    lastContact: Math.floor(Date.now() / 1000),
    region: 'middle_east',
  },
  {
    icao24: '80166d',
    callsign: 'AXB390',
    country: 'India',
    lat: 23.672,
    lng: 57.432,
    altitudeMeters: 10721,
    altitudeFeet: 35174,
    velocityKmh: 949,
    velocityKnots: 512,
    heading: 126,
    verticalRateMs: 4.8,
    squawk: '0525',
    isEmergency: false,
    onGround: false,
    lastContact: Math.floor(Date.now() / 1000),
    region: 'middle_east',
  },
  {
    icao24: '3c65c2',
    callsign: 'DLH630',
    country: 'Germany',
    lat: 28.125,
    lng: 48.421,
    altitudeMeters: 11200,
    altitudeFeet: 36745,
    velocityKmh: 890,
    velocityKnots: 480,
    heading: 130,
    verticalRateMs: -0.5,
    squawk: '3412',
    isEmergency: false,
    onGround: false,
    lastContact: Math.floor(Date.now() / 1000),
    region: 'middle_east',
  },
  {
    icao24: '44012e',
    callsign: 'RCH814',
    country: 'United States',
    lat: 32.551,
    lng: 35.852,
    altitudeMeters: 8500,
    altitudeFeet: 27887,
    velocityKmh: 760,
    velocityKnots: 410,
    heading: 210,
    verticalRateMs: 0,
    squawk: '7700',
    isEmergency: true,
    onGround: false,
    lastContact: Math.floor(Date.now() / 1000),
    region: 'middle_east',
  },
  {
    icao24: '508012',
    callsign: 'UKR902',
    country: 'Ukraine',
    lat: 49.839,
    lng: 24.029,
    altitudeMeters: 9200,
    altitudeFeet: 30184,
    velocityKmh: 810,
    velocityKnots: 437,
    heading: 275,
    verticalRateMs: 1.2,
    squawk: '4201',
    isEmergency: false,
    onGround: false,
    lastContact: Math.floor(Date.now() / 1000),
    region: 'eastern_europe',
  },
  {
    icao24: '780d32',
    callsign: 'CAL511',
    country: 'Taiwan',
    lat: 23.512,
    lng: 119.854,
    altitudeMeters: 10100,
    altitudeFeet: 33136,
    velocityKmh: 870,
    velocityKnots: 470,
    heading: 45,
    verticalRateMs: 0,
    squawk: '1205',
    isEmergency: false,
    onGround: false,
    lastContact: Math.floor(Date.now() / 1000),
    region: 'taiwan_strait',
  },
]

export const FALLBACK_FLIGHT_RADAR_REPORT: FlightRadarReport = {
  flights: FALLBACK_FLIGHTS,
  totalFlights: FALLBACK_FLIGHTS.length,
  emergencyFlights: FALLBACK_FLIGHTS.filter((f) => f.isEmergency),
  regions: {
    middleEast: FALLBACK_FLIGHTS.filter((f) => f.region === 'middle_east').length,
    easternEurope: FALLBACK_FLIGHTS.filter((f) => f.region === 'eastern_europe').length,
    taiwanStrait: FALLBACK_FLIGHTS.filter((f) => f.region === 'taiwan_strait').length,
  },
  generatedAt: new Date().toISOString(),
}

/**
 * OpenSky Network API'sinden canlı stratejik uçuş telemetrisini çeker.
 */
export async function fetchFlightRadarReport(theater: StrategicTheater = 'middle_east'): Promise<FlightRadarReport> {
  const cacheKey = `${CACHE_KEY}-${theater}`

  return getCachedOrFetch<FlightRadarReport>(
    cacheKey,
    CACHE_TTL_SECONDS,
    async () => {
      const bbox = STRATEGIC_BOUNDING_BOXES[theater]
      const url = `${OPENSKY_BASE_URL}?lamin=${bbox.lamin}&lomin=${bbox.lomin}&lamax=${bbox.lamax}&lomax=${bbox.lomax}`

      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        next: { revalidate: 60 },
      })

      if (!response.ok) {
        throw new Error(`OpenSky Network HTTP ${response.status}`)
      }

      const json = await response.json()
      const rawStates: OpenSkyStateTuple[] = Array.isArray(json.states) ? json.states : []

      const parsedFlights: FlightState[] = []
      for (const tuple of rawStates) {
        const flight = parseFlightState(tuple, theater)
        if (flight) {
          parsedFlights.push(flight)
        }
      }

      // Çok fazla uçak varsa (örneğin 1000+), performansı korumak için en yüksek irtifa ve acil durumdakileri sırala
      parsedFlights.sort((a, b) => {
        if (a.isEmergency && !b.isEmergency) return -1
        if (!a.isEmergency && b.isEmergency) return 1
        return b.altitudeMeters - a.altitudeMeters
      })

      // Tek ekranda maksimum 150 stratejik hava unsuru tutarak 60 FPS'i koru
      const flights = parsedFlights.slice(0, 150)
      const emergencyFlights = flights.filter((f) => f.isEmergency)

      return {
        flights,
        totalFlights: flights.length,
        emergencyFlights,
        regions: {
          middleEast: theater === 'middle_east' ? flights.length : 0,
          easternEurope: theater === 'eastern_europe' ? flights.length : 0,
          taiwanStrait: theater === 'taiwan_strait' ? flights.length : 0,
        },
        generatedAt: new Date().toISOString(),
      }
    },
    FALLBACK_FLIGHT_RADAR_REPORT
  )
}
