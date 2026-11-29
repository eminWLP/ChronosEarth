/**
 * ChronosEarth — Coğrafi Hesaplama ve Olay Filtreleme Web Worker'ı
 * Ana render döngüsünü (Three.js 60 FPS) dondurmamak için ağır Haversine,
 * tehdit analizi ve GeoJSON filtreleme işlemlerini arka planda yürütür.
 * %100 Yerel çalışır, sıfır maliyetlidir.
 */

import type { WorldEvent } from '@/types/event'

export interface GeoWorkerPayload {
  events: WorldEvent[]
  activeCategory: string
  minSeverity: number
  timeRangeHours: number | 'all'
  countryCode?: string | null
  searchQuery?: string
}

export interface GeoWorkerResult {
  filteredEvents: WorldEvent[]
  threatScore: number
  categoryCounts: Record<string, number>
  computationTimeMs: number
}

// Web Worker kodunu inline çalıştırılabilir fonksiyon olarak hazırlar
export const WORKER_SCRIPT = `
self.onmessage = function(e) {
  const start = performance.now();
  const { events, activeCategory, minSeverity, timeRangeHours, countryCode, searchQuery } = e.data;
  const now = Date.now();
  const q = (searchQuery || '').trim().toLowerCase();

  const counts = { conflict: 0, diplomacy: 0, cyber: 0, disaster: 0 };
  let severitySum = 0;

  const filtered = [];

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];

    // İstatistik sayaçları
    if (counts[ev.category] !== undefined) {
      counts[ev.category]++;
    }
    severitySum += ev.severity;

    // Filtreler
    if (activeCategory !== 'all' && ev.category !== activeCategory) continue;
    if (ev.severity < minSeverity) continue;

    if (timeRangeHours !== 'all') {
      const eventTime = new Date(ev.timestamp).getTime();
      const diffHours = (now - eventTime) / (1000 * 60 * 60);
      if (diffHours > Number(timeRangeHours)) continue;
    }

    if (countryCode && countryCode !== 'all') {
      const c = ev.country.toLowerCase();
      const code = countryCode.toLowerCase();
      if (!c.includes(code)) continue;
    }

    if (q) {
      const inTitle = ev.title.toLowerCase().includes(q);
      const inCountry = ev.country.toLowerCase().includes(q);
      const inSource = ev.source.toLowerCase().includes(q);
      if (!inTitle && !inCountry && !inSource) continue;
    }

    filtered.push(ev);
  }

  // Tehdit skoru algoritması
  const baseCount = filtered.length;
  const criticalCount = filtered.filter(x => x.severity === 3).length;
  const threatScore = Math.min(100, Math.round(baseCount * 1.5 + criticalCount * 6));

  const end = performance.now();

  self.postMessage({
    filteredEvents: filtered,
    threatScore,
    categoryCounts: counts,
    computationTimeMs: Number((end - start).toFixed(2))
  });
};
`

/**
 * Web Worker örneği oluşturan yardımcı factory
 */
export function createGeoWorker(): Worker | null {
  if (typeof window === 'undefined') return null
  try {
    const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' })
    const url = URL.createObjectURL(blob)
    return new Worker(url)
  } catch {
    return null
  }
}
