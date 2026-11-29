import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fetchISSPosition, generateOrbitalGroundTrack } from '@/lib/api/satellite'

describe('satellite API & orbital calculations', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('fetchISSPosition ağ hatasında güvenli fallback pozisyonu döndürmeli', async () => {
    vi.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('Network error'))
    const pos = await fetchISSPosition()
    expect(pos).toBeDefined()
    expect(pos.name).toContain('ISS')
    expect(pos.altitudeKm).toBeGreaterThan(400)
    expect(pos.velocityKmh).toBeGreaterThan(25000)
  })

  it('generateOrbitalGroundTrack geçerli sinüzoidal koordinat dizisi üretmeli', () => {
    const track = generateOrbitalGroundTrack(20, 30, 45)
    expect(track.length).toBe(46)
    track.forEach(([lat, lng]) => {
      expect(lat).toBeGreaterThanOrEqual(-60)
      expect(lat).toBeLessThanOrEqual(60) // ISS eğimi ~51.6°
      expect(lng).toBeGreaterThanOrEqual(-180)
      expect(lng).toBeLessThanOrEqual(180)
    })
  })
})
