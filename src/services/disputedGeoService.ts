import type { DisputedAreaFeature } from '../types/intel';
import { createGeoResourceStore, loadCachedGeoResource } from './geoResourceLoader';
import {
  extractGeometryCenter,
  isStrictWgs84Feature,
  normalizeGeometryForGlobe,
} from './geoWinding';
import { fetchJsonWithTimeout } from './httpClient';

export const DISPUTED_AREAS_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_disputed_areas.geojson';

export const DISPUTED_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const disputedStore = createGeoResourceStore<DisputedAreaFeature>();

interface RawDisputedFeature {
  properties?: Record<string, unknown>;
  geometry?: { type?: string; coordinates?: unknown };
}

interface RawDisputedCollection {
  features?: RawDisputedFeature[];
}

export function mapDisputedGeoFeature(raw: RawDisputedFeature, idx: number): DisputedAreaFeature {
  const p = raw.properties || {};
  const name = String(p.BRK_NAME || p.NAME || p.ADMIN || `Tartışmalı Alan ${idx + 1}`);
  const nameTr = String(p.NAME_TR || p.BRK_NAME || p.NAME || name);
  const administeringCountry = String(p.ADMIN || 'Belirtilmemiş');
  const adminIso3 = String(p.ADM0_A3 || '').toUpperCase();
  const sovereign = String(p.SOVEREIGNT || administeringCountry);
  const note = String(p.NOTE_BRK || 'Tartışmalı sınır / fiili kontrol alanı');
  const type = String(p.TYPE || 'Disputed');
  const center = extractGeometryCenter(raw.geometry);

  return {
    type: 'Feature',
    id: `disputed-${adminIso3.toLowerCase() || 'area'}-${idx}`,
    isDisputedAreaFeature: true,
    geometry: normalizeGeometryForGlobe(raw.geometry || {}),
    properties: {
      name,
      nameTr,
      administeringCountry,
      adminIso3,
      sovereign,
      note,
      type,
      lat: center?.lat ?? 0,
      lng: center?.lng ?? 0,
    },
  };
}

export async function fetchDisputedAreasGeo(options?: { forceRefresh?: boolean }): Promise<DisputedAreaFeature[]> {
  return loadCachedGeoResource<DisputedAreaFeature>({
    store: disputedStore,
    cacheKey: 'global',
    idbKey: 'disputed-geo-v1',
    ttlMs: DISPUTED_CACHE_TTL_MS,
    forceRefresh: options?.forceRefresh === true,
    validateItem: isStrictWgs84Feature,
    fetchItems: async () => {
      const rawData = await fetchJsonWithTimeout<RawDisputedCollection>(DISPUTED_AREAS_URL, 9000);
      if (!rawData || !Array.isArray(rawData.features)) return [];
      return rawData.features.filter(isStrictWgs84Feature).map(mapDisputedGeoFeature);
    },
  });
}
