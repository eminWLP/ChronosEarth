import type { EventCategory } from '@/types/event'

export const CATEGORY_COLORS: Record<EventCategory, string> = {
  conflict: '#ef4444',   // red-500
  diplomacy: '#3b82f6',  // blue-500
  cyber: '#eab308',      // yellow-500
  disaster: '#f97316',   // orange-500
}

export const CATEGORY_GLOW_COLORS: Record<EventCategory, string> = {
  conflict: 'rgba(239, 68, 68, 0.6)',
  diplomacy: 'rgba(59, 130, 246, 0.6)',
  cyber: 'rgba(234, 179, 8, 0.6)',
  disaster: 'rgba(249, 115, 22, 0.6)',
}

export const CATEGORY_BG_CLASSES: Record<EventCategory, string> = {
  conflict: 'bg-red-500/20 text-red-400 border-red-500/30',
  diplomacy: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  cyber: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  disaster: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
}

export function getCategoryColor(category: EventCategory): string {
  return CATEGORY_COLORS[category]
}

export function getCategoryGlow(category: EventCategory): string {
  return CATEGORY_GLOW_COLORS[category]
}

export function getSeverityMultiplier(severity: 1 | 2 | 3): number {
  return severity === 3 ? 1.6 : severity === 2 ? 1.2 : 0.8
}
