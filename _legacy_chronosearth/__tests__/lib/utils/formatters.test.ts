import { describe, it, expect } from 'vitest'
import { formatRelativeTime, formatCoordinates, formatDateTime } from '@/lib/utils/formatters'

describe('formatters', () => {
  describe('formatRelativeTime', () => {
    it('returns "Az önce" for very recent timestamps', () => {
      const now = new Date().toISOString()
      expect(formatRelativeTime(now)).toBe('Az önce')
    })

    it('returns minutes for recent timestamps', () => {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60_000).toISOString()
      expect(formatRelativeTime(fiveMinutesAgo)).toBe('5 dakika önce')
    })

    it('returns hours for older timestamps', () => {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60_000).toISOString()
      expect(formatRelativeTime(twoHoursAgo)).toBe('2 saat önce')
    })
  })

  describe('formatCoordinates', () => {
    it('formats positive lat/lng as K/D', () => {
      expect(formatCoordinates(41.0, 29.0)).toBe('41.0°K, 29.0°D')
    })

    it('formats negative lat as G', () => {
      expect(formatCoordinates(-33.9, 151.2)).toBe('33.9°G, 151.2°D')
    })

    it('formats negative lng as B', () => {
      expect(formatCoordinates(38.9, -77.0)).toBe('38.9°K, 77.0°B')
    })
  })

  describe('formatDateTime', () => {
    it('returns a non-empty string', () => {
      const result = formatDateTime('2026-11-14T10:00:00Z')
      expect(result).toBeTruthy()
      expect(typeof result).toBe('string')
    })
  })
})
