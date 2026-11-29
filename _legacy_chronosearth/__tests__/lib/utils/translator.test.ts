import { describe, it, expect } from 'vitest'
import { cleanAndTranslateTitle, translateCountry } from '@/lib/utils/translator'

describe('Translator & Text Sanitizer', () => {
  it('translates common English country names to Turkish', () => {
    expect(translateCountry('United States')).toBe('ABD')
    expect(translateCountry('Russia')).toBe('Rusya')
    expect(translateCountry('Ukraine')).toBe('Ukrayna')
    expect(translateCountry('Turkey')).toBe('Türkiye')
    expect(translateCountry('')).toBe('Küresel')
  })

  it('translates USGS earthquake titles and formats direction', () => {
    const raw = 'M 4.5 - 12 km WSW of Volcano, Hawaii'
    const cleaned = cleanAndTranslateTitle(raw, 'disaster')
    expect(cleaned).toContain('M 4.5 Deprem')
    expect(cleaned).toContain('BGB')
  })

  it('translates NASA disaster terms like wildfire, volcano, flood', () => {
    expect(cleanAndTranslateTitle('Wildfire - California North', 'disaster')).toContain(
      'Orman Yangını'
    )
    expect(cleanAndTranslateTitle('Volcano Eruption Indonesia', 'disaster')).toContain(
      'Volkanik Patlama'
    )
  })
})
