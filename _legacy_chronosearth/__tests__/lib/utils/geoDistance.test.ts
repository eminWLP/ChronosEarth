import { describe, it, expect } from 'vitest'
import { calculateGeoDistance, formatTacticalDistance } from '@/lib/utils/geoDistance'

describe('geoDistance', () => {
  it('İstanbul ve Ankara arası mesafeyi yaklaşık 350 km hesaplamalı', () => {
    // İstanbul: 41.0082, 28.9784 | Ankara: 39.9334, 32.8597
    const result = calculateGeoDistance(41.0082, 28.9784, 39.9334, 32.8597)
    expect(result.km).toBeGreaterThan(340)
    expect(result.km).toBeLessThan(360)
    expect(result.nauticalMiles).toBeGreaterThan(180)
    expect(result.nauticalMiles).toBeLessThan(200)
    expect(result.bearingDegrees).toBeGreaterThan(90)
    expect(result.bearingDegrees).toBeLessThan(140)
  })

  it('Aynı koordinatlar için mesafe 0 olmalı', () => {
    const result = calculateGeoDistance(35.0, 35.0, 35.0, 35.0)
    expect(result.km).toBe(0)
    expect(result.nauticalMiles).toBe(0)
  })

  it('formatTacticalDistance çıktısı km ve NM içermeli', () => {
    const formatted = formatTacticalDistance(1500, 810)
    expect(formatted).toContain('1.500 km')
    expect(formatted).toContain('810 NM')
  })
})
