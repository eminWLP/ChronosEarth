import { describe, it, expect } from 'vitest'
import { generateGlobeArcs, STRATEGIC_ARCS, COUNTRY_COORDINATES } from '@/lib/api/gdelt'

describe('GDELT & Arcs generator', () => {
  it('generateGlobeArcs generates valid arcs between known countries', () => {
    const arcs = generateGlobeArcs()
    expect(arcs.length).toBeGreaterThan(0)
    for (const arc of arcs) {
      expect(arc.startLat).toBeDefined()
      expect(arc.startLng).toBeDefined()
      expect(arc.endLat).toBeDefined()
      expect(arc.endLng).toBeDefined()
      expect(arc.color).toHaveLength(2)
      expect(arc.label).toBeTruthy()
    }
  })

  it('contains essential strategic geopolitical arcs', () => {
    expect(STRATEGIC_ARCS.some((a) => a.from === 'Rusya' && a.to === 'Ukrayna')).toBe(true)
    expect(COUNTRY_COORDINATES['Ukrayna']).toBeDefined()
    expect(COUNTRY_COORDINATES['Rusya']).toBeDefined()
  })
})
