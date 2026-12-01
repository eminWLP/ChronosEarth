import type { DistrictFeature } from '../types/intel';
import { createGeoResourceStore, loadCachedGeoResource } from './geoResourceLoader';
import {
  extractGeometryCenter,
  isStrictWgs84Feature,
  normalizeGeometryForGlobe,
  toFiniteCoord,
} from './geoWinding';
import { fetchJsonWithTimeout } from './httpClient';

export const DISTRICT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const districtStore = createGeoResourceStore<DistrictFeature>();

interface RawGeoFeature {
  properties?: Record<string, unknown>;
  geometry?: { type?: string; coordinates?: unknown };
}

interface RawGeoCollection {
  features?: RawGeoFeature[];
}

async function fetchDistrictFeaturesFromSources(
  code: string,
  code3: string,
  iso3: string
): Promise<DistrictFeature[]> {
  let rawData: RawGeoCollection | null = null;
  if (code3) {
    try {
      const directUrl = `https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/${code3}/ADM2/geoBoundaries-${code3}-ADM2_simplified.geojson`;
      rawData = await fetchJsonWithTimeout<RawGeoCollection>(directUrl, 20000);
    } catch {
      try {
        const metaUrl = `https://www.geoboundaries.org/api/current/gbOpen/${code3}/ADM2/`;
        const meta = await fetchJsonWithTimeout<{ simplifiedGeometryGeoJSON?: string }>(metaUrl, 8000);
        if (meta?.simplifiedGeometryGeoJSON) {
          rawData = await fetchJsonWithTimeout<RawGeoCollection>(meta.simplifiedGeometryGeoJSON, 20000);
        }
      } catch (err) {
        console.debug('geoBoundaries ilçe (ADM2) sınırları alınamadı:', code3, err);
      }
    }
  }

  if (!rawData || !Array.isArray(rawData.features)) {
    return [];
  }

  return rawData.features.filter(isStrictWgs84Feature).map((f, idx) => {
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

  return loadCachedGeoResource<DistrictFeature>({
    store: districtStore,
    cacheKey,
    idbKey: `dist-geo-v1-${cacheKey}`,
    ttlMs: DISTRICT_CACHE_TTL_MS,
    forceRefresh,
    validateItem: isStrictWgs84Feature,
    fetchItems: () => fetchDistrictFeaturesFromSources(code, code3, iso3),
  });
}
