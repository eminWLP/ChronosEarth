import { describe, it, expect } from 'vitest'
import { STRATEGIC_INFRASTRUCTURE, INFRASTRUCTURE_CONFIG } from '@/lib/data/infrastructure'

describe('strategic infrastructure dataset', () => {
  it('tüm kritik tesislerin geçerli koordinatlara ve tiplere sahip olduğunu doğrulamalı', () => {
    expect(STRATEGIC_INFRASTRUCTURE.length).toBeGreaterThanOrEqual(10)

    for (const item of STRATEGIC_INFRASTRUCTURE) {
      expect(item.lat).toBeGreaterThanOrEqual(-90)
      expect(item.lat).toBeLessThanOrEqual(90)
      expect(item.lng).toBeGreaterThanOrEqual(-180)
      expect(item.lng).toBeLessThanOrEqual(180)
      expect(['nuclear', 'submarine_cable', 'naval_base', 'air_base']).toContain(item.type)
      expect(INFRASTRUCTURE_CONFIG[item.type]).toBeDefined()
    }
  })

  it('Zaporijya Nükleer Santrali ve MAREA kablosunun veri kümesinde bulunduğunu doğrulamalı', () => {
    const znpp = STRATEGIC_INFRASTRUCTURE.find((i) => i.id === 'npp-zaporizhzhia')
    expect(znpp).toBeDefined()
    expect(znpp?.type).toBe('nuclear')

    const marea = STRATEGIC_INFRASTRUCTURE.find((i) => i.id === 'cable-marea')
    expect(marea).toBeDefined()
    expect(marea?.type).toBe('submarine_cable')
  })
})
