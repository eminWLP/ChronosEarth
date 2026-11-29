import { describe, it, expect } from 'vitest'
import { ACTIVE_FRONTLINES } from '@/lib/data/frontlines'

describe('active frontlines dataset', () => {
  it('tüm cephe ve koridorların en az 2 geçerli koordinat noktasına sahip olduğunu doğrulamalı', () => {
    expect(ACTIVE_FRONTLINES.length).toBeGreaterThanOrEqual(5)

    for (const fl of ACTIVE_FRONTLINES) {
      expect(fl.points.length).toBeGreaterThanOrEqual(2)
      for (const [lat, lng] of fl.points) {
        expect(lat).toBeGreaterThanOrEqual(-90)
        expect(lat).toBeLessThanOrEqual(90)
        expect(lng).toBeGreaterThanOrEqual(-180)
        expect(lng).toBeLessThanOrEqual(180)
      }
    }
  })

  it('Ukrayna Doğu Cephesi ve Kızıldeniz koridorunun mevcut olduğunu doğrulamalı', () => {
    const ukraine = ACTIVE_FRONTLINES.find((f) => f.id === 'fl-ukraine-east')
    expect(ukraine).toBeDefined()
    expect(ukraine?.status).toBe('AKTİF ÇATIŞMA')

    const redsea = ACTIVE_FRONTLINES.find((f) => f.id === 'fl-redsea-corridor')
    expect(redsea).toBeDefined()
    expect(redsea?.status).toBe('DENİZ GÜVENLİK KORİDORU')
  })
})
