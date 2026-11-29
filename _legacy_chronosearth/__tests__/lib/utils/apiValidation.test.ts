import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  clampNumber,
  sanitizeString,
  validateEnum,
  isAllowedUpstreamUrl,
  fetchWithSizeLimit,
} from '@/lib/utils/apiValidation'

describe('API Validation & Cyber Hardening Utilities', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  describe('clampNumber', () => {
    it('clamps numbers within range', () => {
      expect(clampNumber(5, 1, 10, 5)).toBe(5)
      expect(clampNumber(-5, 1, 10, 5)).toBe(1)
      expect(clampNumber(50, 1, 10, 5)).toBe(10)
    })

    it('returns fallback for invalid inputs', () => {
      expect(clampNumber('invalid', 1, 10, 7)).toBe(7)
      expect(clampNumber(NaN, 1, 10, 3)).toBe(3)
      expect(clampNumber(undefined, 1, 10, 2)).toBe(2)
    })
  })

  describe('sanitizeString', () => {
    it('strips dangerous injection characters', () => {
      const malicious = '<script>alert("xss")</script>; DROP TABLE users; --'
      const sanitized = sanitizeString(malicious)
      expect(sanitized).not.toContain('<')
      expect(sanitized).not.toContain('>')
      expect(sanitized).not.toContain(';')
      expect(sanitized).not.toContain('"')
      expect(sanitized).toContain('scriptalertxssscript')
    })

    it('limits max length', () => {
      const longStr = 'a'.repeat(200)
      expect(sanitizeString(longStr, 50)).toHaveLength(50)
    })

    it('handles non-string values safely', () => {
      expect(sanitizeString(null)).toBe('')
      expect(sanitizeString(undefined)).toBe('')
      expect(sanitizeString(12345)).toBe('')
    })
  })

  describe('validateEnum', () => {
    const validRoles = ['admin', 'analyst', 'viewer'] as const

    it('accepts valid enum values', () => {
      expect(validateEnum('admin', validRoles, 'viewer')).toBe('admin')
      expect(validateEnum('analyst', validRoles, 'viewer')).toBe('analyst')
    })

    it('returns fallback for unauthorized enum values', () => {
      expect(validateEnum('superadmin', validRoles, 'viewer')).toBe('viewer')
      expect(validateEnum('', validRoles, 'viewer')).toBe('viewer')
      expect(validateEnum(null, validRoles, 'viewer')).toBe('viewer')
    })
  })

  describe('isAllowedUpstreamUrl (SSRF Protection)', () => {
    it('allows verified open intelligence sources', () => {
      expect(isAllowedUpstreamUrl('https://api.gdeltproject.org/api/v2/doc')).toBe(true)
      expect(isAllowedUpstreamUrl('https://earthquake.usgs.gov/fdsnws/event/1')).toBe(true)
      expect(isAllowedUpstreamUrl('https://feodotracker.abuse.ch/downloads/ipblocklist.json')).toBe(true)
      expect(isAllowedUpstreamUrl('https://services.swpc.noaa.gov/json/planetary_k_index_1m.json')).toBe(true)
    })

    it('blocks unauthorized external and internal hosts (SSRF prevention)', () => {
      expect(isAllowedUpstreamUrl('http://api.gdeltproject.org/api')).toBe(false) // HTTP blocked
      expect(isAllowedUpstreamUrl('https://localhost:8080/evil')).toBe(false)
      expect(isAllowedUpstreamUrl('https://169.254.169.254/latest/meta-data/')).toBe(false)
      expect(isAllowedUpstreamUrl('https://malicious-c2-server.com/payload')).toBe(false)
      expect(isAllowedUpstreamUrl('invalid-url')).toBe(false)
    })
  })

  describe('fetchWithSizeLimit (DoS / Oversized Payload Protection)', () => {
    it('returns text response for normal sized content', async () => {
      const mockText = '{"status":"ok"}'
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({ 'content-length': String(mockText.length) }),
        text: async () => mockText,
      }) as unknown as typeof fetch

      const result = await fetchWithSizeLimit('https://api.gdeltproject.org/test')
      expect(result).toBe(mockText)
    })

    it('rejects responses exceeding MAX_RESPONSE_BYTES header', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: new Headers({ 'content-length': '10485760' }), // 10MB
        text: async () => 'huge payload',
      }) as unknown as typeof fetch

      await expect(fetchWithSizeLimit('https://api.gdeltproject.org/large')).rejects.toThrow(
        /Response too large/
      )
    })
  })
})
