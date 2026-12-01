import type { IntelEvent } from '../types/intel';

/**
 * Küre ülke aktivite renklendirmesi için yalnızca kesin/yaklaşık koordinatı
 * ve doğrulanmış ülke ISO3 kodu olan olayları sayar (P-03 gereği başlıkta adı geçen
 * pimsiz haberler ülke sayacına dahil edilmez).
 */
export function computeCountryEventCounts(events: IntelEvent[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const ev of events) {
    if (!ev.countryIso3 || ev.lat === null || ev.lng === null) continue;
    const iso = ev.countryIso3.toUpperCase();
    counts.set(iso, (counts.get(iso) || 0) + 1);
  }
  return counts;
}

export function getCountryChoroplethColor(count: number, maxCount: number, isTactical: boolean): string {
  if (count <= 0 || maxCount <= 0) {
    return isTactical ? 'rgba(15, 23, 42, 0.72)' : 'rgba(15, 23, 42, 0.24)';
  }
  const ratio = Math.min(1, Math.log1p(count) / Math.log1p(maxCount));
  if (ratio >= 0.7) {
    return isTactical ? 'rgba(245, 158, 11, 0.52)' : 'rgba(245, 158, 11, 0.42)';
  }
  if (ratio >= 0.35) {
    return isTactical ? 'rgba(56, 189, 248, 0.42)' : 'rgba(56, 189, 248, 0.34)';
  }
  return isTactical ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.16)';
}
