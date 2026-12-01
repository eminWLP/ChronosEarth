import type { DisputedAreaFeature } from '../types/intel';
import {
  extractGeometryCenter,
  isStrictWgs84Feature,
  normalizeGeometryForGlobe,
} from './geoWinding';
import { fetchJsonWithTimeout } from './httpClient';
import { idbGet, idbSet } from './idbCache';

export const DISPUTED_AREAS_URL =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_disputed_areas.geojson';

export const DISPUTED_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

let disputedMemoryCache: DisputedAreaFeature[] | null = null;
let inFlightDisputedRequest: Promise<DisputedAreaFeature[]> | null = null;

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

async function loadDisputedAreas(forceRefresh = false): Promise<DisputedAreaFeature[]> {
  const cached = await idbGet<DisputedAreaFeature[]>('disputed-geo-v1');
  const hasValidCached = Boolean(
    cached &&
    Array.isArray(cached.payload) &&
    cached.payload.length > 0 &&
    cached.payload.every(isStrictWgs84Feature)
  );
  const isFreshCached =
    hasValidCached && cached !== null && Date.now() - cached.savedAt < DISPUTED_CACHE_TTL_MS;

  if (!forceRefresh && isFreshCached && cached) {
    disputedMemoryCache = cached.payload;
    return cached.payload;
  }

  try {
    const rawData = await fetchJsonWithTimeout<RawDisputedCollection>(DISPUTED_AREAS_URL, 9000);
    if (!rawData || !Array.isArray(rawData.features)) {
      if (hasValidCached && cached) {
        disputedMemoryCache = cached.payload;
        return cached.payload;
      }
      return [];
    }

    const features = rawData.features
      .filter(isStrictWgs84Feature)
      .map(mapDisputedGeoFeature);

    if (features.length > 0) {
      disputedMemoryCache = features;
      await idbSet('disputed-geo-v1', features);
    }
    return features;
  } catch (err) {
    console.debug('Natural Earth tartışmalı alanlar yüklenemedi:', err);
    if (hasValidCached && cached) {
      disputedMemoryCache = cached.payload;
      return cached.payload;
    }
    return [];
  }
}

export async function fetchDisputedAreasGeo(options?: { forceRefresh?: boolean }): Promise<DisputedAreaFeature[]> {
  const forceRefresh = options?.forceRefresh === true;
  if (!forceRefresh && disputedMemoryCache) {
    return disputedMemoryCache;
  }
  if (!forceRefresh && inFlightDisputedRequest) {
    return inFlightDisputedRequest;
  }

  const req = loadDisputedAreas(forceRefresh).finally(() => {
    inFlightDisputedRequest = null;
  });
  inFlightDisputedRequest = req;
  return req;
}
