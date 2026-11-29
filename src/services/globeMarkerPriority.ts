import type { SeverityLevel } from '../types/intel';

export type GlobeMarkerKind = 'event' | 'cluster' | 'chokepoint' | 'region';

/** Stable stacking order so urgent and selected markers remain actionable when they overlap. */
export function getGlobeMarkerZIndex(
  kind: GlobeMarkerKind,
  severity?: SeverityLevel,
  isSelected = false,
): number {
  if (isSelected) {
    if (kind === 'event') return 30;
    if (kind === 'chokepoint') return 28;
    if (kind === 'region') return 25;
  }

  if (kind === 'event' || kind === 'cluster') {
    if (severity === 'kritik') return kind === 'event' ? 22 : 18;
    if (severity === 'yuksek') return kind === 'event' ? 20 : 16;
    return kind === 'event' ? 12 : 14;
  }

  return kind === 'chokepoint' ? 8 : 5;
}
