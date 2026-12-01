import { TURKEY_PROVINCES } from '../data/provinces';
import type { ProvinceFeature } from '../types/intel';
import { createGeoResourceStore, loadCachedGeoResource } from './geoResourceLoader';
import {
  extractGeometryCenter,
  isStrictWgs84Feature,
  normalizeGeometryForGlobe,
  toFiniteCoord,
} from './geoWinding';
import { fetchJsonWithTimeout } from './httpClient';

export { isStrictWgs84Feature };

export const PROVINCE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const provinceStore = createGeoResourceStore<ProvinceFeature>();

interface RawProvinceFeature {
  properties?: Record<string, unknown>;
  geometry?: { type?: string; coordinates?: unknown };
}

interface RawProvinceCollection {
  features?: RawProvinceFeature[];
}

async function fetchProvinceFeaturesFromSources(
  code: string,
  code3: string,
  iso3: string,
  forceRefresh: boolean
): Promise<ProvinceFeature[]> {
  let rawData: RawProvinceCollection | null = null;

  const shouldPreferRemoteFirst = forceRefresh || (code !== 'tr' && code3 !== 'TUR');
  if (shouldPreferRemoteFirst && code3) {
    try {
      const directUrl = `https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/${code3}/ADM1/geoBoundaries-${code3}-ADM1_simplified.geojson`;
      rawData = await fetchJsonWithTimeout<RawProvinceCollection>(directUrl, 7000);
    } catch {
      try {
        const metaUrl = `https://www.geoboundaries.org/api/current/gbOpen/${code3}/ADM1/`;
        const meta = await fetchJsonWithTimeout<{ simplifiedGeometryGeoJSON?: string }>(metaUrl, 4000);
        if (meta?.simplifiedGeometryGeoJSON) {
          rawData = await fetchJsonWithTimeout<RawProvinceCollection>(meta.simplifiedGeometryGeoJSON, 7000);
        }
      } catch (err) {
        console.debug('geoBoundaries il sınırları alınamadı:', code3, err);
      }
    }
  }

  if ((!rawData || !Array.isArray(rawData.features)) && (code === 'tr' || code3 === 'TUR')) {
    try {
      rawData = await fetchJsonWithTimeout<RawProvinceCollection>('/data/tr-provinces.json', 5000);
    } catch (err) {
      console.debug('Türkiye yerel il sınırları okunamadı:', err);
    }
  }

  if (!rawData || !Array.isArray(rawData.features)) {
    return [];
  }

  const trMetaByName = new Map(TURKEY_PROVINCES.map((p) => [p.name.toLowerCase(), p]));
  const validFeatures = rawData.features.filter(isStrictWgs84Feature);

  return validFeatures.map((f, idx) => {
    const p = f.properties || {};
    const provName = String(p.shapeName || p.name || p.NAME || `Bölge ${idx + 1}`);
    const trMeta = code === 'tr' || code3 === 'TUR' ? trMetaByName.get(provName.toLowerCase()) : null;
    const center = extractGeometryCenter(f.geometry);
    const normalizedGeom = normalizeGeometryForGlobe(f.geometry || {});
    const lat = toFiniteCoord(p.latitude) ?? trMeta?.lat ?? center?.lat ?? 0;
    const lng = toFiniteCoord(p.longitude) ?? trMeta?.lng ?? center?.lng ?? 0;
    const hcRaw = String(p.shapeISO || p['hc-key'] || `${code || code3.toLowerCase()}-${idx}`);

    return {
      type: 'Feature' as const,
      id: `prov-${code || code3.toLowerCase()}-${String(p.shapeISO || p['hc-key'] || p.plate || idx)}`,
      isProvinceFeature: true as const,
      geometry: normalizedGeom,
      properties: {
        name: provName,
        countryIso3: code3 || iso3.toUpperCase(),
        countryIso2: code.toUpperCase(),
        type: String(p.shapeType || p.type || p['type-en'] || (code === 'tr' ? 'İl' : 'İdari Bölge')),
        hcKey: hcRaw.toLowerCase(),
        lat,
        lng,
        population: trMeta?.population || (p.population ? Number(p.population) : undefined),
        plateCode: trMeta?.plateCode || (p.plate ? String(p.plate) : p.shapeISO ? String(p.shapeISO) : p['postal-code'] ? String(p['postal-code']) : undefined),
        region: trMeta?.region || (p.region ? String(p.region) : p.subregion ? String(p.subregion) : undefined),
      },
    };
  });
}

export async function fetchCountryProvincesGeo(
  iso2: string,
  iso3: string,
  options?: { forceRefresh?: boolean }
): Promise<ProvinceFeature[]> {
  const code = (iso2 || '').toLowerCase().trim();
  const code3 = (iso3 || '').toUpperCase().trim();
  if (!code && !code3) return [];

  const cacheKey = code || code3.toLowerCase();
  const forceRefresh = options?.forceRefresh === true;

  return loadCachedGeoResource<ProvinceFeature>({
    store: provinceStore,
    cacheKey,
    idbKey: `prov-geo-v6-${cacheKey}`,
    ttlMs: PROVINCE_CACHE_TTL_MS,
    forceRefresh,
    validateItem: isStrictWgs84Feature,
    fetchItems: () => fetchProvinceFeaturesFromSources(code, code3, iso3, forceRefresh),
  });
}
