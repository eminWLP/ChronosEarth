import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchCirclCveFeed, FALLBACK_CVE_REPORT } from '@/lib/api/cve'
import { clearMemoryCache } from '@/lib/api/cache'

describe('CIRCL CVE Açık Güvenlik Zafiyet İstemcisi', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    clearMemoryCache()
  })

  it('CIRCL API yanıtını doğru parse edip zafiyet raporuna dönüştürmelidir', async () => {
    const mockApiResponse = [
      {
        id: 'PYSEC-2025-99',
        aliases: ['CVE-2025-9999'],
        details: 'Test kritik zafiyet açıklaması.',
        published: '2026-03-15T12:00:00Z',
        affected: [{ package: { name: 'test-crypto-lib' } }],
        severity: [{ type: 'CVSS_V3', score: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H' }],
        references: [{ url: 'https://cve.circl.lu/cve/CVE-2025-9999' }],
      },
    ]

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockApiResponse,
      })
    )

    const report = await fetchCirclCveFeed()
    expect(report).toBeDefined()
    expect(report.advisories.length).toBeGreaterThan(0)
    const adv = report.advisories.find((a) => a.cveId === 'CVE-2025-9999')
    expect(adv).toBeDefined()
    expect(adv?.severityLevel).toBe('CRITICAL')
    expect(adv?.affectedPackage).toBe('test-crypto-lib')
  })

  it('ağ hatası durumunda güvenli FALLBACK_CVE_REPORT döndürmelidir', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')))

    const report = await fetchCirclCveFeed()
    expect(report).toBeDefined()
    expect(report.advisories.length).toBe(FALLBACK_CVE_REPORT.advisories.length)
  })
})
