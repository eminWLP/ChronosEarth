import { describe, it, expect } from 'vitest'
import { analyzeChokepoints } from '@/lib/data/chokepoints'
import type { WorldEvent } from '@/types/event'

describe('analyzeChokepoints utility', () => {
  it('8 stratejik boğaz listesini eksiksiz döndürmeli', () => {
    const list = analyzeChokepoints([])
    expect(list.length).toBe(8)
    expect(list.every((cp) => cp.threatLevel === 'NORMAL')).toBe(true)
  })

  it('Hürmüz Boğazı yakınında kritik olay olduğunda tehdit seviyesini yükseltmeli', () => {
    const mockEvents: WorldEvent[] = [
      {
        id: 'cp-evt-1',
        title: 'Hürmüz Tanker Gerilimi',
        description: 'Basra Körfezi çıkışında devriye botları arasında sürtüşme yaşandı.',
        category: 'conflict',
        severity: 3,
        lat: 26.5,
        lng: 56.3, // Hürmüz Boğazı'nın hemen yanı
        country: 'İran',
        timestamp: new Date().toISOString(),
        source: 'GDELT',
      },
    ]

    const list = analyzeChokepoints(mockEvents)
    const hormuz = list.find((cp) => cp.id === 'hormuz')
    expect(hormuz).toBeDefined()
    expect(hormuz?.incidentCount).toBe(1)
    expect(hormuz?.criticalCount).toBe(1)
    expect(hormuz?.threatLevel).toBe('YÜKSEK GERİLİM')
  })
})
