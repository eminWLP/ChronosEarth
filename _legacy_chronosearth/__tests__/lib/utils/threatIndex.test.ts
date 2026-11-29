import { describe, it, expect } from 'vitest'
import { calculateThreatIndex } from '@/lib/utils/threatIndex'
import type { WorldEvent } from '@/types/event'

describe('calculateThreatIndex utility', () => {
  it('boş olay listesinde nominal düşük risk döndürmeli', () => {
    const res = calculateThreatIndex([])
    expect(res.score).toBeLessThanOrEqual(25)
    expect(res.level).toBe('DÜŞÜK')
    expect(res.criticalEventsCount).toBe(0)
  })

  it('çoklu kritik çatışma ve siber olaylarında KRİTİK seviye hesaplamalı', () => {
    const mockEvents: WorldEvent[] = Array.from({ length: 15 }, (_, i) => ({
      id: `evt-${i}`,
      title: `Kritik Olay ${i}`,
      description: `Otomatik üretilmiş kritik olay detayı ${i}`,
      category: i % 2 === 0 ? 'conflict' : 'cyber',
      severity: 3,
      lat: 45.0,
      lng: 35.0,
      country: 'Testland',
      timestamp: new Date().toISOString(),
      source: 'GDELT',
    }))

    const res = calculateThreatIndex(mockEvents)
    expect(res.score).toBeGreaterThanOrEqual(80)
    expect(res.level).toBe('KRİTİK')
    expect(res.criticalEventsCount).toBe(15)
  })

  it('orta seviye olaylarda ORTA veya YÜKSEK düzey tayin etmeli', () => {
    const mockEvents: WorldEvent[] = [
      {
        id: 'evt-1',
        title: 'Deprem Test',
        description: 'Ege kıyılarında hissedilen sarsıntı.',
        category: 'disaster',
        severity: 2,
        magnitude: 5.5,
        depthKm: 10,
        lat: 38.0,
        lng: 27.0,
        country: 'Türkiye',
        timestamp: new Date().toISOString(),
        source: 'USGS',
      },
      {
        id: 'evt-2',
        title: 'Diplomatik Görüşme',
        description: 'Bölgesel güvenlik ve ticaret anlaşması müzakeresi.',
        category: 'diplomacy',
        severity: 1,
        lat: 50.0,
        lng: 14.0,
        country: 'Çekya',
        timestamp: new Date().toISOString(),
        source: 'GDELT',
      },
    ]

    const res = calculateThreatIndex(mockEvents)
    expect(res.score).toBeGreaterThanOrEqual(12)
    expect(res.score).toBeLessThan(70)
  })
})
