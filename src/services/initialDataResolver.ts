import type { CountryGeoCollection, WorldIntelPayload } from '../types/intel';
import { sanitizeHttpUrl } from './urlSanitizer';

const CATEGORIES = new Set(['catisma', 'diplomasi', 'ekonomi', 'afet', 'teknoloji', 'gundem']);
const SEVERITIES = new Set(['kritik', 'yuksek', 'orta', 'dusuk']);
const PROVIDERS = new Set(['GDELT', 'USGS', 'EMSC', 'EONET', 'NWS', 'GDACS', 'SWPC', 'WIKIMEDIA', 'SİSTEM']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isIntelEvent(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return typeof value.id === 'string'
    && typeof value.titleTr === 'string'
    && typeof value.originalTitle === 'string'
    && typeof value.summaryTr === 'string'
    && CATEGORIES.has(String(value.category))
    && SEVERITIES.has(String(value.severity))
    && PROVIDERS.has(String(value.provider))
    && (value.lat === null || (typeof value.lat === 'number' && Number.isFinite(value.lat) && Math.abs(value.lat) <= 90))
    && (value.lng === null || (typeof value.lng === 'number' && Number.isFinite(value.lng) && Math.abs(value.lng) <= 180))
    && ((value.lat === null) === (value.lng === null))
    && typeof value.publishedAt === 'string'
    && Number.isFinite(Date.parse(value.publishedAt))
    && (value.url === undefined || (typeof value.url === 'string' && (value.url.trim() === '' || sanitizeHttpUrl(value.url) !== '')))
    && (value.imageUrl === undefined || value.imageUrl === null || (typeof value.imageUrl === 'string' && (value.imageUrl.trim() === '' || sanitizeHttpUrl(value.imageUrl) !== '')))
    && typeof value.sourceScore === 'number'
    && Number.isFinite(value.sourceScore);
}

export interface InitialDataResolution {
  intel: WorldIntelPayload;
  countries: CountryGeoCollection;
  intelFromCache: boolean;
}

function parseWorldIntelPayload(value: unknown): WorldIntelPayload | null {
  if (!isRecord(value) || typeof value.generatedAt !== 'string' || !Number.isFinite(Date.parse(value.generatedAt))
    || !Array.isArray(value.events) || !isRecord(value.stats)) return null;

  return {
    ...(value as unknown as WorldIntelPayload),
    events: value.events.filter(isIntelEvent) as WorldIntelPayload['events'],
  };
}

function isCountryFeature(value: unknown): boolean {
  if (!isRecord(value) || value.type !== 'Feature' || !isRecord(value.properties) || !isRecord(value.geometry)) return false;
  const properties = value.properties;
  const geometry = value.geometry;
  const rings: unknown[] = geometry.type === 'Polygon' && Array.isArray(geometry.coordinates)
    ? geometry.coordinates
    : geometry.type === 'MultiPolygon' && Array.isArray(geometry.coordinates)
      ? geometry.coordinates.flatMap((polygon) => Array.isArray(polygon) ? polygon : [])
      : [];
  return typeof properties.iso2 === 'string'
    && typeof properties.iso3 === 'string'
    && typeof properties.nameTr === 'string'
    && typeof properties.lat === 'number' && Number.isFinite(properties.lat) && Math.abs(properties.lat) <= 90
    && typeof properties.lng === 'number' && Number.isFinite(properties.lng) && Math.abs(properties.lng) <= 180
    && rings.length > 0
    && rings.every((ring) => Array.isArray(ring)
      && ring.length >= 4
      && ring.every((point) => Array.isArray(point)
        && point.length >= 2
        && typeof point[0] === 'number' && Number.isFinite(point[0]) && Math.abs(point[0]) <= 180
        && typeof point[1] === 'number' && Number.isFinite(point[1]) && Math.abs(point[1]) <= 90));
}

function parseCountryCollection(value: unknown): CountryGeoCollection | null {
  if (!isRecord(value) || value.type !== 'FeatureCollection' || !Array.isArray(value.features)) return null;
  return {
    ...(value as unknown as CountryGeoCollection),
    features: value.features.filter(isCountryFeature) as CountryGeoCollection['features'],
  };
}

export function resolveInitialData(
  worldIntel: unknown,
  fallbackIntel: unknown,
  countries: unknown,
  cachedIntel: WorldIntelPayload | null,
  cachedCountries: CountryGeoCollection | null,
  emergencyIntel: WorldIntelPayload,
): InitialDataResolution {
  const world = parseWorldIntelPayload(worldIntel);
  const fallback = parseWorldIntelPayload(fallbackIntel);
  const cached = parseWorldIntelPayload(cachedIntel);
  const resolvedIntel = world?.events.length
    ? { intel: world, intelFromCache: false }
    : fallback?.events.length
      ? { intel: fallback, intelFromCache: false }
      : cached
        ? { intel: cached, intelFromCache: true }
        : world
          ? { intel: world, intelFromCache: false }
          : fallback
            ? { intel: fallback, intelFromCache: false }
            : { intel: emergencyIntel, intelFromCache: false };

  const liveCountries = parseCountryCollection(countries);
  const cachedCountryCollection = parseCountryCollection(cachedCountries);
  const resolvedCountries = liveCountries?.features.length
    ? liveCountries
    : cachedCountryCollection || liveCountries || {
      type: 'FeatureCollection' as const,
      generatedAt: new Date().toISOString(),
      features: [],
    };

  return { ...resolvedIntel, countries: resolvedCountries };
}
