import type { IntelEvent } from '../types/intel';

export interface GlobeDensityPoint {
  lat: number;
  lng: number;
  weight: number;
}

export interface GlobeDensityLayer {
  id: string;
  points: GlobeDensityPoint[];
  bandwidth: number;
  topAltitude: number;
}

export const MIN_DENSITY_EVENT_COUNT = 3;

export function isGlobeDensityEvent(event: IntelEvent): event is IntelEvent & { lat: number; lng: number } {
  return (event.locationPrecision === 'exact' || event.locationPrecision === 'approximate')
    && event.lat !== null && event.lng !== null
    && Number.isFinite(event.lat) && Number.isFinite(event.lng)
    && Math.abs(event.lat) <= 90 && Math.abs(event.lng) <= 180;
}

export function countGlobeDensityEvents(events: IntelEvent[]): number {
  return events.reduce((count, event) => count + Number(isGlobeDensityEvent(event)), 0);
}

export function createGlobeDensityLayer(
  events: IntelEvent[],
  detailLevel: 0 | 1 | 2,
): GlobeDensityLayer[] {
  const points = events
    .filter(isGlobeDensityEvent)
    .map((event) => ({ lat: event.lat!, lng: event.lng!, weight: 1 }));

  if (points.length < MIN_DENSITY_EVENT_COUNT) return [];

  return [{
    id: 'filtered-event-density',
    points,
    bandwidth: detailLevel === 2 ? 5 : detailLevel === 1 ? 2.5 : 1.25,
    topAltitude: detailLevel === 2 ? 0.032 : detailLevel === 1 ? 0.024 : 0.016,
  }];
}

export function getGlobeDensityColor(value: number): string {
  const t = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const stops = [
    { at: 0, rgb: [45, 212, 191] },
    { at: 0.52, rgb: [250, 204, 21] },
    { at: 1, rgb: [239, 68, 68] },
  ];
  const lower = t <= stops[1].at ? stops[0] : stops[1];
  const upper = t <= stops[1].at ? stops[1] : stops[2];
  const mix = (t - lower.at) / (upper.at - lower.at);
  const channels = lower.rgb.map((value, index) => Math.round(value + (upper.rgb[index] - value) * mix));
  return `rgb(${channels.join(', ')})`;
}
