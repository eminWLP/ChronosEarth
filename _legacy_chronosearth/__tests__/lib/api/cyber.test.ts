import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  generateCyberThreatArcs,
  PRESET_CYBER_VECTORS,
  fetchCyberThreatReport,
  type FeodoTrackerEntry,
} from '@/lib/api/cyber'
import { memoryCache } from '@/lib/api/cache'

describe('Cyber Threat Matrix & Arcs', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    memoryCache.clear()
  })

  it('generateCyberThreatArcs produces valid arcs with category cyber', () => {
    const arcs = generateCyberThreatArcs()
    expect(arcs.length).toBe(PRESET_CYBER_VECTORS.length)
    for (const arc of arcs) {
      expect(arc.category).toBe('cyber')
      expect(arc.color[0]).toMatch(/^#[0-9a-fA-F]{6}$/)
      expect(arc.color[1]).toMatch(/^#[0-9a-fA-F]{6}$/)
      expect(arc.label).toContain('SİBER TEHDİT')
      expect(arc.startLat).toBeDefined()
      expect(arc.startLng).toBeDefined()
      expect(arc.endLat).toBeDefined()
      expect(arc.endLng).toBeDefined()
    }
  })

  it('fetchCyberThreatReport parses live Feodo tracker C2 entries and creates cyber events', async () => {
    const mockNodes: FeodoTrackerEntry[] = [
      {
        ip_address: '198.51.100.23',
        port: 443,
        status: 'online',
        hostname: 'node1.test',
        as_number: 1234,
        as_name: 'TEST-ASN',
        country: 'TR',
        first_seen: '2026-03-01',
        last_online: '2026-03-14',
        malware: 'QakBot',
      },
      {
        ip_address: '198.51.100.88',
        port: 8080,
        status: 'offline',
        hostname: null,
        as_number: 5678,
        as_name: 'MOCK-ASN',
        country: 'DE',
        first_seen: '2026-02-10',
        last_online: '2026-03-01',
        malware: 'Emotet',
      },
    ]

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockNodes,
    }) as unknown as typeof fetch

    const report = await fetchCyberThreatReport()
    expect(report.activeBotnetCount).toBe(1)
    expect(report.totalTrackedNodes).toBe(2)
    expect(report.topMalwareFamilies).toHaveLength(2)
    expect(report.events.length).toBeGreaterThan(0)
    expect(report.events[0].category).toBe('cyber')
    expect(report.events[0].title).toContain('QakBot')
    expect(report.rings.length).toBe(1) // 1 online node -> 1 ring
    expect(report.rings[0].id).toContain('198-51-100-23')
  })

  it('fetchCyberThreatReport falls back gracefully on network error', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network offline'))

    const report = await fetchCyberThreatReport()
    expect(report.nodes.length).toBeGreaterThan(0)
    expect(report.activeBotnetCount).toBe(5)
    expect(report.arcs.length).toBeGreaterThan(0)
    expect(report.rings.length).toBeGreaterThan(0)
  })
})
