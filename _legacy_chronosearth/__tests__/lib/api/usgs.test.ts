import { describe, it, expect } from 'vitest'
import { extractCountryFromPlace } from '@/lib/api/usgs'

describe('USGS API utilities', () => {
  it('extractCountryFromPlace extracts country from comma separated text', () => {
    expect(extractCountryFromPlace('12 km WSW of Volcano, Hawaii')).toBe('Hawaii')
    expect(extractCountryFromPlace('Central Mid-Atlantic Ridge')).toBe('Central Mid-Atlantic Ridge')
    expect(extractCountryFromPlace('off the coast of Oregon')).toBe('Oregon')
    expect(extractCountryFromPlace('')).toBe('Küresel')
  })
})
