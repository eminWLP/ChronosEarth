import { describe, it, expect } from 'vitest'
import {
  exportEventsToGeoJSON,
  exportEventsToCSV,
  exportSITREPReport,
  exportUserSettings,
  validateAndImportUserSettings,
  sanitizeCsvCell,
  type AppSettings,
} from '@/lib/utils/exporter'
import type { WorldEvent } from '@/types/event'

const mockEvents: WorldEvent[] = [
  {
    id: 'test-1',
    title: 'Ankara Güvenlik Zirvesi',
    description: 'Açıklama',
    category: 'diplomacy',
    severity: 2,
    lat: 39.9,
    lng: 32.8,
    country: 'Türkiye',
    source: 'GDELT',
    timestamp: '2026-11-14T10:00:00Z',
    sourceUrl: 'https://example.com/test-1',
  },
  {
    id: 'test-2',
    title: 'Ege Denizi Depremi',
    description: 'Açıklama',
    category: 'disaster',
    severity: 3,
    lat: 38.5,
    lng: 26.5,
    country: 'Türkiye',
    source: 'USGS',
    timestamp: '2026-11-14T11:00:00Z',
    magnitude: 5.8,
    depthKm: 10,
  },
]

describe('exporter utility', () => {
  it('exportEventsToGeoJSON geçerli bir GeoJSON FeatureCollection üretmeli', () => {
    const raw = exportEventsToGeoJSON(mockEvents)
    const parsed = JSON.parse(raw)

    expect(parsed.type).toBe('FeatureCollection')
    expect(parsed.features).toHaveLength(2)
    expect(parsed.features[0].geometry.coordinates).toEqual([32.8, 39.9])
    expect(parsed.features[0].properties.title).toBe('Ankara Güvenlik Zirvesi')
  })

  it('exportEventsToCSV geçerli virgülle ayrılmış başlık ve satırlar üretmeli', () => {
    const csv = exportEventsToCSV(mockEvents)
    const lines = csv.split('\n')

    expect(lines.length).toBe(3)
    expect(lines[0]).toContain('id,title,category,severity')
    expect(lines[1]).toContain('"test-1"')
    expect(lines[2]).toContain('"test-2"')
  })

  it('sanitizeCsvCell zararlı CSV ve formül enjeksiyonu (OWASP CSV Injection) girişimlerini nötralize etmeli', () => {
    expect(sanitizeCsvCell('=cmd|/C calc!A0')).toBe("\"'=cmd|/C calc!A0\"")
    expect(sanitizeCsvCell('+1+2')).toBe("\"'+1+2\"")
    expect(sanitizeCsvCell('-5')).toBe("\"'-5\"")
    expect(sanitizeCsvCell('@SUM(1,2)')).toBe("\"'@SUM(1,2)\"")
    expect(sanitizeCsvCell('\tmalicious')).toBe("\"'\tmalicious\"")
    expect(sanitizeCsvCell('Normal Haber')).toBe('"Normal Haber"')
    expect(sanitizeCsvCell(null)).toBe('""')
  })

  it('exportSITREPReport geçerli Markdown durum raporu üretmeli', () => {
    const md = exportSITREPReport(mockEvents, {
      focusTitle: 'Türkiye Odaklı',
      threatScore: 45,
      spaceWeatherKp: 3.5,
      geomagneticStormLevel: 'G0 (Sakin)',
      activeCyberBotnetCount: 12,
    })
    expect(md).toContain('CHRONOSEARTH OSINT İSTİHBARAT DURUM RAPORU')
    expect(md).toContain('Türkiye Odaklı')
    expect(md).toContain('Ankara Güvenlik Zirvesi')
    expect(md).toContain('Ege Denizi Depremi')
    expect(md).toContain('SİBER VE UZAY GÜVENLİK TELEMETRİSİ')
    expect(md).toContain('3.5/9')
    expect(md).toContain('12 aktif komuta sunucusu')
  })

  it('exportUserSettings ve validateAndImportUserSettings ayarları doğru serialize/deserialize etmeli', () => {
    const settings: AppSettings = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ecoMode: true,
      isMuted: false,
      voiceEnabled: true,
      showFrontlines: true,
      showInfrastructure: true,
      showTerminator: true,
      showNightLights: false,
      showSatellite: true,
      showHeatmap: false,
      defconMode: false,
      minSeverity: 2,
      countryFocusCode: 'TR',
      watchlist: [{ id: 'wl-tr', name: 'Türkiye', type: 'country', countryCode: 'TR' }],
    }

    const exported = exportUserSettings(settings)
    const imported = validateAndImportUserSettings(exported)

    expect(imported).not.toBeNull()
    expect(imported?.ecoMode).toBe(true)
    expect(imported?.countryFocusCode).toBe('TR')
    expect(imported?.watchlist).toHaveLength(1)
  })
})
