import type { DistrictFeature } from '../types/intel';
import {
  extractGeometryCenter,
  isStrictWgs84Feature,
  normalizeGeometryForGlobe,
  toFiniteCoord,
} from './geoWinding';
import { fetchJsonWithTimeout } from './httpClient';
import { idbGet, idbSet } from './idbCache';

export const DISTRICT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const districtGeoMemoryCache = new Map<string, DistrictFeature[]>();
const inFlightDistrictRequests = new Map<string, Promise<DistrictFeature[]>>();

interface RawGeoFeature {
  properties?: Record<string, unknown>;
  geometry?: { type?: string; coordinates?: unknown };
}

interface RawGeoCollection {
  features?: RawGeoFeature[];
}

async function loadDistrictFeatures(
  code: string,
  code3: string,
  iso3: string,
  cacheKey: string,
  forceRefresh = false
): Promise<DistrictFeature[]> {
  const cached = await idbGet<DistrictFeature[]>('dist-geo-v1-' + cacheKey);
  const hasValidCached = Boolean(
    cached &&
    Array.isArray(cached.payload) &&
    cached.payload.length > 0 &&
    cached.payload.every(isStrictWgs84Feature)
  );
  const isFreshCached = hasValidCached && cached !== null && Date.now() - cached.savedAt < DISTRICT_CACHE_TTL_MS;

  if (!forceRefresh && isFreshCached && cached) {
    districtGeoMemoryCache.set(cacheKey, cached.payload);
    return cached.payload;
  }

  let rawData: RawGeoCollection | null = null;
  if (code3) {
    try {
      const directUrl = `https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/${code3}/ADM2/geoBoundaries-${code3}-ADM2_simplified.geojson`;
      rawData = await fetchJsonWithTimeout<RawGeoCollection>(directUrl, 9000);
    } catch {
      try {
        const metaUrl = `https://www.geoboundaries.org/api/current/gbOpen/${code3}/ADM2/`;
        const meta = await fetchJsonWithTimeout<{ simplifiedGeometryGeoJSON?: string }>(metaUrl, 5000);
        if (meta?.simplifiedGeometryGeoJSON) {
          rawData = await fetchJsonWithTimeout<RawGeoCollection>(meta.simplifiedGeometryGeoJSON, 9000);
        }
      } catch (err) {
        console.debug('geoBoundaries ilçe (ADM2) sınırları alınamadı:', code3, err);
      }
    }
  }

  if (!rawData || !Array.isArray(rawData.features)) {
    if (hasValidCached && cached) {
      districtGeoMemoryCache.set(cacheKey, cached.payload);
      return cached.payload;
    }
    return [];
  }

  const validFeatures = rawData.features.filter(isStrictWgs84Feature);
  const features: DistrictFeature[] = validFeatures.map((f, idx) => {
    const p = f.properties || {};
    const name = String(p.shapeName || p.name || p.NAME || `İlçe ${idx + 1}`);
    const shapeId = String(p.shapeID || p.shapeISO || `${code || code3.toLowerCase()}-adm2-${idx}`);
    const center = extractGeometryCenter(f.geometry);
    const lat = toFiniteCoord(p.latitude) ?? center?.lat ?? 0;
    const lng = toFiniteCoord(p.longitude) ?? center?.lng ?? 0;

    return {
      type: 'Feature' as const,
      id: `dist-${code || code3.toLowerCase()}-${shapeId}-${idx}`,
      isDistrictFeature: true as const,
      geometry: normalizeGeometryForGlobe(f.geometry || {}),
      properties: {
        name,
        countryIso3: code3 || iso3.toUpperCase(),
        countryIso2: code.toUpperCase(),
        type: String(p.shapeType || (code === 'tr' ? 'İlçe' : 'ADM2')),
        shapeId,
        lat,
        lng,
      },
    };
  });

  if (features.length > 0) {
    districtGeoMemoryCache.set(cacheKey, features);
    await idbSet('dist-geo-v1-' + cacheKey, features);
  }
  return features;
}

export async function fetchCountryDistrictsGeo(
  iso2: string,
  iso3: string,
  options?: { forceRefresh?: boolean }
): Promise<DistrictFeature[]> {
  const code = (iso2 || '').toLowerCase().trim();
  const code3 = (iso3 || '').toUpperCase().trim();
  if (!code && !code3) return [];

  const cacheKey = code || code3.toLowerCase();
  const forceRefresh = options?.forceRefresh === true;

  if (!forceRefresh && districtGeoMemoryCache.has(cacheKey)) {
    return districtGeoMemoryCache.get(cacheKey)!;
  }

  const existingRequest = !forceRefresh ? inFlightDistrictRequests.get(cacheKey) : undefined;
  if (existingRequest) {
    return existingRequest;
  }

  const request = loadDistrictFeatures(code, code3, iso3, cacheKey, forceRefresh).finally(() => {
    inFlightDistrictRequests.delete(cacheKey);
  });
  inFlightDistrictRequests.set(cacheKey, request);
  return request;
}
