import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  parseFirmsCsv,
  fetchFirmsThermalReport,
} from '@/lib/api/firms'

describe('NASA FIRMS Termal & Yangın Uydu İstemcisi', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  const sampleCsv = `latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,confidence,version,bright_ti5,frp,daynight
48.512,37.621,345.2,0.4,0.6,2026-03-30,0145,N,h,2.0NRT,295.1,115.8,N
32.145,45.214,320.5,0.5,0.7,2026-03-30,0230,N,n,2.0NRT,290.0,42.3,D
-3.210,-60.120,310.0,0.4,0.6,2026-03-30,0315,N,l,2.0NRT,288.0,12.5,D`

  it('FIRMS CSV metnini doğru parse etmeli ve FRP değerine göre sıralamalıdır', () => {
    const hotspots = parseFirmsCsv(sampleCsv)
    expect(hotspots.length).toBe(3)

    // En yüksek FRP ilk sırada olmalı (115.8 MW)
    expect(hotspots[0].frp).toBe(115.8)
    expect(hotspots[0].lat).toBe(48.512)
    expect(hotspots[0].lng).toBe(37.621)
    expect(hotspots[0].confidence).toBe('h')
    expect(hotspots[0].dayNight).toBe('N')

    // İkinci sırada 42.3 MW
    expect(hotspots[1].frp).toBe(42.3)
  })

  it('boş veya geçersiz CSV verildiğinde boş dizi döndürmelidir', () => {
    expect(parseFirmsCsv('')).toEqual([])
    expect(parseFirmsCsv('invalid,header,only')).toEqual([])
  })

  it('ağ hatası durumunda güvenli FALLBACK_FIRMS_REPORT döndürmelidir', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('FIRMS connection error')))

    const report = await fetchFirmsThermalReport(10)
    expect(report).toBeDefined()
    expect(report.events.length).toBeGreaterThan(0)
    expect(report.events[0].source).toBe('FIRMS')
    expect(report.rings.length).toBeGreaterThan(0)
  })
})
