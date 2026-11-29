import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  fetchFlightRadarReport,
  isEmergencySquawk,
  parseFlightState,
  FALLBACK_FLIGHT_RADAR_REPORT,
  STRATEGIC_BOUNDING_BOXES,
} from '@/lib/api/opensky'
import { clearMemoryCache } from '@/lib/api/cache'

describe('OpenSky Network ADS-B Uçuş Radarı İstemcisi', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    clearMemoryCache()
  })

  it('isEmergencySquawk acil durum kodlarını (7700, 7600, 7500) doğru tespit etmelidir', () => {
    expect(isEmergencySquawk('7700')).toBe(true)
    expect(isEmergencySquawk('7600')).toBe(true)
    expect(isEmergencySquawk('7500')).toBe(true)
    expect(isEmergencySquawk(' 7700 ')).toBe(true)
    expect(isEmergencySquawk('1200')).toBe(false)
    expect(isEmergencySquawk('2145')).toBe(false)
    expect(isEmergencySquawk(null)).toBe(false)
    expect(isEmergencySquawk('')).toBe(false)
  })

  it('parseFlightState OpenSky ham vektörünü doğru FlightState nesnesine dönüştürmelidir', () => {
    // [icao24, callsign, country, time_pos, last_contact, lon, lat, baro_alt, on_ground, vel, track, vert_rate, sensors, geo_alt, squawk, spi, pos_src]
    const sampleTuple = [
      '4b1812',
      'THY101  ',
      'Turkey',
      1794736200,
      1794736200,
      28.9784,
      41.0082,
      10000, // 10000m
      false, // on_ground
      250, // 250 m/s
      90, // track
      2.5, // vertical_rate
      null,
      9950,
      '7700', // squawk emergency
      false,
      0,
    ] as Parameters<typeof parseFlightState>[0]

    const flight = parseFlightState(sampleTuple, 'middle_east')
    expect(flight).not.toBeNull()
    expect(flight?.icao24).toBe('4b1812')
    expect(flight?.callsign).toBe('THY101')
    expect(flight?.country).toBe('Turkey')
    expect(flight?.lat).toBe(41.0082)
    expect(flight?.lng).toBe(28.9784)
    expect(flight?.altitudeMeters).toBe(10000)
    expect(flight?.altitudeFeet).toBe(32808)
    expect(flight?.velocityKmh).toBe(900) // 250 * 3.6
    expect(flight?.velocityKnots).toBe(486) // 250 * 1.94384
    expect(flight?.heading).toBe(90)
    expect(flight?.isEmergency).toBe(true)
    expect(flight?.region).toBe('middle_east')
  })

  it('parseFlightState yerde olan veya koordinatı eksik uçakları filtrelemelidir', () => {
    const onGroundTuple = [
      '4b1813',
      'THY102',
      'Turkey',
      1794736200,
      1794736200,
      28.9784,
      41.0082,
      50,
      true, // Yerde (on_ground)
      0,
      0,
      0,
      null,
      null,
      '1200',
      false,
      0,
    ] as Parameters<typeof parseFlightState>[0]

    expect(parseFlightState(onGroundTuple)).toBeNull()

    const noCoordTuple = [
      '4b1814',
      'THY103',
      'Turkey',
      1794736200,
      1794736200,
      null,
      null,
      10000,
      false,
      200,
      0,
      0,
      null,
      null,
      null,
      false,
      0,
    ] as Parameters<typeof parseFlightState>[0]

    expect(parseFlightState(noCoordTuple)).toBeNull()
  })

  it('fetchFlightRadarReport API yanıtını başarıyla parse edip sıralamalıdır', async () => {
    const mockApiResponse = {
      time: 1794736200,
      states: [
        [
          '80166d',
          'AXB390  ',
          'India',
          1794736200,
          1794736200,
          57.4323,
          23.6723,
          10721,
          false,
          263,
          126,
          4.8,
          null,
          10645,
          '0525',
          false,
          0,
        ],
        [
          '44012e',
          'RCH814  ',
          'United States',
          1794736200,
          1794736200,
          35.852,
          32.551,
          8500,
          false,
          211,
          210,
          0,
          null,
          8400,
          '7700',
          false,
          0,
        ],
      ],
    }

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockApiResponse,
      })
    )

    const report = await fetchFlightRadarReport('middle_east')
    expect(report).toBeDefined()
    expect(report.flights.length).toBe(2)
    // Acil durum uçağı ilk sırada olmalı
    expect(report.flights[0].callsign).toBe('RCH814')
    expect(report.flights[0].isEmergency).toBe(true)
    expect(report.emergencyFlights.length).toBe(1)
  })

  it('ağ hatası veya rate limit durumunda güvenli FALLBACK_FLIGHT_RADAR_REPORT döndürmelidir', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('OpenSky Network 429 Too Many Requests')))

    const report = await fetchFlightRadarReport('eastern_europe')
    expect(report).toBeDefined()
    expect(report.flights.length).toBe(FALLBACK_FLIGHT_RADAR_REPORT.flights.length)
    expect(report.emergencyFlights.length).toBeGreaterThan(0)
  })

  it('stratejik kriz bölgeleri koordinat sınırları tanımlı olmalıdır', () => {
    expect(STRATEGIC_BOUNDING_BOXES.middle_east).toBeDefined()
    expect(STRATEGIC_BOUNDING_BOXES.eastern_europe).toBeDefined()
    expect(STRATEGIC_BOUNDING_BOXES.taiwan_strait).toBeDefined()
    expect(STRATEGIC_BOUNDING_BOXES.middle_east.lamin).toBeLessThan(STRATEGIC_BOUNDING_BOXES.middle_east.lamax)
  })
})
