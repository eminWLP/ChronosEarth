import type { IntelEvent } from '../../types/intel';
import { hashStableId } from './shared';

export interface UsgsGeoJson {
  features: Array<{
    id: string;
    geometry: { coordinates: [number, number, number] };
    properties: {
      mag: number;
      place: string;
      time: number;
      status: string;
      tsunami: number;
      url: string;
    };
  }>;
}

export interface EmscFeature {
  id?: string;
  geometry?: { type?: string; coordinates?: [number, number, number?] };
  properties?: {
    source_id?: string;
    source_catalog?: string;
    time?: string;
    lastupdate?: string;
    flynn_region?: string;
    lat?: number;
    lon?: number;
    depth?: number;
    mag?: number;
    magtype?: string;
    auth?: string;
    unid?: string;
  };
}

export interface EmscGeoJson {
  type?: string;
  features?: EmscFeature[];
}

export interface NearestCountryMatch {
  iso3: string;
  nameTr: string;
}

function normalizeSourceTimestamp(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}

function sanitizeUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : fallback;
  } catch {
    return fallback;
  }
}

export function clientTranslateUsgsPlace(place: string): string {
  const dirMap: Record<string, string> = {
    N: 'kuzeyinde', NNE: 'kuzey-kuzeydoğusunda', NE: 'kuzeydoğusunda', ENE: 'doğu-kuzeydoğusunda',
    E: 'doğusunda', ESE: 'doğu-güneydoğusunda', SE: 'güneydoğusunda', SSE: 'güney-güneydoğusunda',
    S: 'güneyinde', SSW: 'güney-güneybatısında', SW: 'güneybatısında', WSW: 'batı-güneybatısında',
    W: 'batısında', WNW: 'batı-kuzeybatısında', NW: 'kuzeybatısında', NNW: 'kuzey-kuzeybatısında',
  };
  const m = (place || '').match(/^(\d+(?:\.\d+)?)\s*km\s+([NSEW]{1,3})\s+of\s+(.+)$/i);
  if (!m) return place || 'Küresel Sismik Bölge';
  const [, km, dir, target] = m;
  return `${target} — ${km} km ${dirMap[dir.toUpperCase()] || 'yakınında'}`;
}

export function mapUsgsFeatureToIntelEvent(
  feature: NonNullable<UsgsGeoJson['features']>[number],
  findNearestCountry: (lat: number, lng: number) => NearestCountryMatch | null
): IntelEvent | null {
  if (feature?.properties?.mag == null || !Array.isArray(feature?.geometry?.coordinates)) return null;
  const [lng, lat, depthKm] = feature.geometry.coordinates;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const mag = Number(feature.properties.mag);
  if (!Number.isFinite(mag)) return null;
  const eventDate = new Date(feature.properties.time);
  const publishedAt = Number.isFinite(feature.properties.time) && Number.isFinite(eventDate.getTime())
    ? eventDate.toISOString()
    : null;
  if (!publishedAt) return null;

  const nearest = findNearestCountry(lat, lng);
  const placeTr = clientTranslateUsgsPlace(feature.properties.place);
  const severity = mag >= 6.0 ? 'kritik' : mag >= 4.8 ? 'yuksek' : mag >= 3.8 ? 'orta' : 'dusuk';
  const reviewStatus = feature.properties.status === 'reviewed' ? 'reviewed' : 'automatic';
  const depth = Number.isFinite(Number(depthKm)) ? Number(Number(depthKm).toFixed(1)) : 0;

  return {
    id: `usgs-${feature.id}`,
    titleTr: `${mag.toFixed(1)} Büyüklüğünde Deprem — ${placeTr}`,
    originalTitle: `M ${mag.toFixed(1)} - ${feature.properties.place}`,
    summaryTr: `USGS canlı sismik akışı tarafından ${depth.toFixed(1)} km derinlikte tespit edildi (${reviewStatus === 'reviewed' ? 'Uzman onaylı' : 'Otomatik çözüm'}).`,
    category: 'afet',
    severity,
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
    countryIso3: nearest?.iso3 || null,
    countryNameTr: nearest?.nameTr || 'Açık Deniz / Bölgesel',
    locationNameTr: placeTr,
    publishedAt,
    sourceDomain: 'earthquake.usgs.gov',
    sourceCountry: 'Küresel',
    sourceCount: 1,
    sourceScore: reviewStatus === 'reviewed' ? 99 : 93,
    url: sanitizeUrl(feature.properties.url, 'https://earthquake.usgs.gov/earthquakes/map/'),
    provider: 'USGS',
    magnitude: mag,
    depthKm: depth,
    reviewStatus,
    locationPrecision: 'exact',
  };
}

export function mapEmscFeatureToIntelEvent(
  feature: EmscFeature,
  findNearestCountry: (lat: number, lng: number) => NearestCountryMatch | null
): IntelEvent | null {
  const properties = feature?.properties;
  const coords = feature?.geometry?.coordinates;
  const mag = Number(properties?.mag);
  const lng = Array.isArray(coords) ? Number(coords[0]) : Number(properties?.lon);
  const lat = Array.isArray(coords) ? Number(coords[1]) : Number(properties?.lat);
  const rawDepth = Array.isArray(coords) && coords[2] !== undefined
    ? Math.abs(Number(coords[2]))
    : Number(properties?.depth ?? 0);

  if (!properties || !Number.isFinite(mag) || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return null;
  }

  const publishedAt = normalizeSourceTimestamp(properties.time || properties.lastupdate);
  if (!publishedAt) return null;

  const regionLabel = properties.flynn_region?.trim() || `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
  const nearest = findNearestCountry(lat, lng);
  const severity = mag >= 6.0 ? 'kritik' : mag >= 4.8 ? 'yuksek' : mag >= 3.8 ? 'orta' : 'dusuk';
  const depth = Number.isFinite(rawDepth) ? Number(rawDepth.toFixed(1)) : 0;
  const unid = properties.unid || feature.id || properties.source_id || hashStableId(`${publishedAt}-${lat}-${lng}-${mag}`);
  const authority = properties.auth?.trim() || properties.source_catalog || 'EMSC-RTS';

  return {
    id: `emsc-${unid}`,
    titleTr: `${mag.toFixed(1)} Büyüklüğünde Deprem — ${regionLabel}`,
    originalTitle: `M ${mag.toFixed(1)} - ${regionLabel}`,
    summaryTr: `EMSC SeismicPortal (${authority}) tarafından ${depth.toFixed(1)} km derinlikte bildirildi. Kaynak: EMSC-CSEM SeismicPortal (CC BY 4.0).`,
    category: 'afet',
    severity,
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
    countryIso3: nearest?.iso3 || null,
    countryNameTr: nearest?.nameTr || 'Açık Deniz / Bölgesel',
    locationNameTr: regionLabel,
    publishedAt,
    sourceDomain: 'seismicportal.eu',
    sourceCountry: 'Avrupa-Akdeniz',
    sourceName: 'EMSC-CSEM SeismicPortal (CC BY 4.0)',
    sourceCount: 1,
    sourceScore: 95,
    url: `https://www.seismicportal.eu/eventdetails.html?unid=${encodeURIComponent(unid)}`,
    provider: 'EMSC',
    magnitude: mag,
    depthKm: depth,
    reviewStatus: 'automatic',
    locationPrecision: 'exact',
  };
}

function approxKmBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLng = (((lng2 - lng1 + 540) % 360) - 180) * toRad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function deduplicateSeismicEvents(usgsEvents: IntelEvent[], emscEvents: IntelEvent[]): IntelEvent[] {
  if (usgsEvents.length === 0) return emscEvents;
  return emscEvents.filter((emsc) => {
    if (emsc.lat === null || emsc.lng === null) return true;
    const emscTime = Date.parse(emsc.publishedAt);
    const emscMag = emsc.magnitude ?? 0;

    return !usgsEvents.some((usgs) => {
      if (usgs.lat === null || usgs.lng === null) return false;
      const usgsTime = Date.parse(usgs.publishedAt);
      if (!Number.isFinite(usgsTime) || !Number.isFinite(emscTime)) return false;
      if (Math.abs(emscTime - usgsTime) > 180_000) return false;
      if (Math.abs(emscMag - (usgs.magnitude ?? 0)) > 0.5) return false;
      return approxKmBetween(emsc.lat!, emsc.lng!, usgs.lat, usgs.lng) <= 50;
    });
  });
}
