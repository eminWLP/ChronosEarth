import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchSpaceWeather } from '@/lib/api/spaceWeather'
import { memoryCache } from '@/lib/api/cache'

describe('NOAA Space Weather Client', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    memoryCache.clear()
  })

  it('parses latest Kp index entry and returns G-scale categorization accurately', async () => {
    const mockData = [
      {
        time_tag: '2026-11-14 18:00:00.000',
        kp_index: 2.33,
        estimated_kp: 2.33,
        kp: '2o',
      },
      {
        time_tag: '2026-11-14 19:00:00.000',
        kp_index: 7.67,
        estimated_kp: 7.67,
        kp: '8-',
      },
    ]

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockData,
    }) as unknown as typeof fetch

    const report = await fetchSpaceWeather()
    expect(report.kpIndex).toBe(7.67)
    expect(report.stormLevel).toBe('G3 - GÜÇLÜ')
    expect(report.stormColor).toBe('#f97316')
    expect(report.gpsImpact).toBe('YÜKSEK HATA RİSKİ')
    expect(report.radioBlackout).toBe('ORTA')
    expect(report.auroraVisibilityLat).toBe(50)
  })

  it('handles extreme G5 storm when Kp >= 9', async () => {
    const mockData = [
      {
        time_tag: '2026-11-14 20:00:00.000',
        kp_index: 9.0,
        estimated_kp: 9.0,
        kp: '9o',
      },
    ]

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockData,
    }) as unknown as typeof fetch

    const report = await fetchSpaceWeather()
    expect(report.kpIndex).toBe(9.0)
    expect(report.stormLevel).toBe('G5 - AŞIRI')
    expect(report.gpsImpact).toBe('KRİTİK KESİNTİ')
    expect(report.auroraVisibilityLat).toBe(40)
  })

  it('returns graceful fallback report when API fails or response is empty', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'))

    const report = await fetchSpaceWeather()
    expect(report.stormLevel).toBe('G0 - SAKİN')
    expect(report.stormColor).toBe('#10b981')
    expect(report.gpsImpact).toBe('NORMAL')
    expect(report.radioBlackout).toBe('YOK')
  })
})
