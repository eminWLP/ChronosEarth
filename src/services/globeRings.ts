import type { IntelEvent } from '../types/intel';

export interface GeographicPoint {
  lat: number;
  lng: number;
}

const SEVERITY_RANK: Record<IntelEvent['severity'], number> = {
  dusuk: 0,
  orta: 1,
  yuksek: 2,
  kritik: 3,
};

function angularDistanceDegrees(a: GeographicPoint, b: GeographicPoint): number {
  const toRadians = Math.PI / 180;
  const latitudeA = a.lat * toRadians;
  const latitudeB = b.lat * toRadians;
  const latitudeDelta = (b.lat - a.lat) * toRadians;
  const longitudeDelta = (((b.lng - a.lng + 540) % 360) - 180) * toRadians;
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(latitudeA) * Math.cos(latitudeB) * Math.sin(longitudeDelta / 2) ** 2;
  return 2 * Math.asin(Math.sqrt(Math.min(1, haversine))) / toRadians;
}

function hasValidCoordinates(event: IntelEvent): event is IntelEvent & GeographicPoint {
  return event.lat !== null && event.lng !== null
    && Number.isFinite(event.lat) && Number.isFinite(event.lng)
    && Math.abs(event.lat) <= 90 && Math.abs(event.lng) <= 180;
}

export function selectGlobeRingEvents(
  events: IntelEvent[],
  selectedEvent: IntelEvent | null,
  viewCenter: GeographicPoint,
  limit: number,
  disabled = false,
): IntelEvent[] {
  if (disabled || !Number.isFinite(limit) || limit <= 0) return [];

  const candidates = events.filter((event): event is IntelEvent & GeographicPoint => hasValidCoordinates(event)
    && (event.severity === 'kritik' || event.severity === 'yuksek' || event.id === selectedEvent?.id));

  if (selectedEvent && hasValidCoordinates(selectedEvent)
    && !candidates.some((event) => event.id === selectedEvent.id)) {
    candidates.push(selectedEvent);
  }

  return candidates
    .sort((a, b) => Number(b.id === selectedEvent?.id) - Number(a.id === selectedEvent?.id)
      || angularDistanceDegrees(a, viewCenter) - angularDistanceDegrees(b, viewCenter)
      || SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]
      || (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0))
    .slice(0, Math.floor(limit));
}
