import { describe, it, expect } from 'vitest'
import { getSubsolarPoint, getTerminatorCoordinates } from '@/lib/utils/sunCalc'

describe('sunCalc', () => {
  it('getSubsolarPoint geçerli enlem ve boylam sınırları üretmeli', () => {
    const point = getSubsolarPoint(new Date())
    // Deklinasyon -24° ile +24° arasında olmalıdır
    expect(point.lat).toBeGreaterThanOrEqual(-24)
    expect(point.lat).toBeLessThanOrEqual(24)

    // Boylam -180° ile +180° arasında olmalıdır
    expect(point.lng).toBeGreaterThanOrEqual(-180)
    expect(point.lng).toBeLessThanOrEqual(180)
  })

  it('UTC 12:00 anında boylam sıfıra (Greenwich) yakın olmalı', () => {
    const testDate = new Date('2026-06-21T12:00:00Z')
    const point = getSubsolarPoint(testDate)
    expect(Math.abs(point.lng)).toBeLessThan(15) // 1 saatlik tolerans
    expect(point.lat).toBeGreaterThan(20) // Yaz ekinoksu kuzeyde
  })

  it('getTerminatorCoordinates istenen sayıda koordinat çifti döndürmeli', () => {
    const coords = getTerminatorCoordinates(new Date(), 60)
    expect(coords.length).toBe(61) // 0..numPoints döngüsü
    coords.forEach(([lat, lng]) => {
      expect(lat).toBeGreaterThanOrEqual(-90)
      expect(lat).toBeLessThanOrEqual(90)
      expect(lng).toBeGreaterThanOrEqual(-180)
      expect(lng).toBeLessThanOrEqual(180)
    })
  })
})
