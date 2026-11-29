import { describe, it, expect } from 'vitest'
import {
  getCategoryColor,
  getCategoryGlow,
  getSeverityMultiplier,
  CATEGORY_COLORS,
} from '@/lib/utils/categoryColors'
import type { EventCategory } from '@/types/event'

describe('categoryColors', () => {
  it('getCategoryColor returns correct hex for each category', () => {
    expect(getCategoryColor('conflict')).toBe('#ef4444')
    expect(getCategoryColor('diplomacy')).toBe('#3b82f6')
    expect(getCategoryColor('cyber')).toBe('#eab308')
    expect(getCategoryColor('disaster')).toBe('#f97316')
  })

  it('getCategoryColor matches CATEGORY_COLORS map', () => {
    const categories: EventCategory[] = ['conflict', 'diplomacy', 'cyber', 'disaster']
    categories.forEach((cat) => {
      expect(getCategoryColor(cat)).toBe(CATEGORY_COLORS[cat])
    })
  })

  it('getCategoryGlow returns rgba string', () => {
    const glow = getCategoryGlow('conflict')
    expect(glow).toMatch(/^rgba\(/)
  })

  it('getSeverityMultiplier scales correctly', () => {
    expect(getSeverityMultiplier(1)).toBe(0.8)
    expect(getSeverityMultiplier(2)).toBe(1.2)
    expect(getSeverityMultiplier(3)).toBe(1.6)
  })
})
