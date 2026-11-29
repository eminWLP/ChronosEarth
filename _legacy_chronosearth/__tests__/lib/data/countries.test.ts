import { describe, it, expect } from 'vitest'
import { PRESET_COUNTRIES, findCountry, eventMatchesCountry } from '@/lib/data/countries'

describe('Country Focus Data & Helpers', () => {
  it('önceden tanımlanmış kritik ülkelerin listesi dolu olmalı', () => {
    expect(PRESET_COUNTRIES.length).toBeGreaterThan(15)
    const tr = PRESET_COUNTRIES.find((c) => c.code === 'TR')
    expect(tr).toBeDefined()
    expect(tr?.name).toBe('Türkiye')
    expect(tr?.lat).toBeCloseTo(39.0)
  })

  it('findCountry Türkçe, İngilizce ve aliaslar ile doğru ülkeyi bulmalı', () => {
    expect(findCountry('Türkiye')?.code).toBe('TR')
    expect(findCountry('turkey')?.code).toBe('TR')
    expect(findCountry('TR')?.code).toBe('TR')
    expect(findCountry('ankara')?.code).toBe('TR')
    expect(findCountry('ukraine')?.code).toBe('UA')
    expect(findCountry('donbas')?.code).toBe('UA')
    expect(findCountry('usa')?.code).toBe('US')
    expect(findCountry('olmayan-ulke-xyz')).toBeNull()
  })

  it('eventMatchesCountry esnek ülke eşleşmesini doğrulamalı', () => {
    const tr = PRESET_COUNTRIES.find((c) => c.code === 'TR')!
    expect(eventMatchesCountry('Türkiye', tr)).toBe(true)
    expect(eventMatchesCountry('Turkey', tr)).toBe(true)
    expect(eventMatchesCountry('Ankara, Turkey', tr)).toBe(true)
    expect(eventMatchesCountry('Almanya', tr)).toBe(false)

    const ua = PRESET_COUNTRIES.find((c) => c.code === 'UA')!
    expect(eventMatchesCountry('Ukrayna', ua)).toBe(true)
    expect(eventMatchesCountry('Kyiv, Ukraine', ua)).toBe(true)
  })
})
