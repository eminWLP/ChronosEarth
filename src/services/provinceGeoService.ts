import { TURKEY_PROVINCES } from '../data/provinces';
import type { ProvinceFeature } from '../types/intel';
import { fetchJsonWithTimeout } from './httpClient';
import { idbGet, idbSet } from './idbCache';

export const PROVINCE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const provinceGeoMemoryCache = new Map<string, ProvinceFeature[]>();
const inFlightProvinceRequests = new Map<string, Promise<ProvinceFeature[]>>();

// GeoJSON RFC 7946 standardına göre halka alanını hesaplar
function signedRingArea(ring: number[][]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const p1 = ring[i];
    const p2 = ring[i + 1];
    if (p1 && p2 && p1.length >= 2 && p2.length >= 2) {
      sum += (p2[0] - p1[0]) * (p2[1] + p1[1]);
    }
  }
  return sum;
}

// ThreeGlobe / d3-geo küresel poligonlarında ters harita sarılmasını önlemek için dış halka CW, delikler CCW yönlendirilir
function rewindRing(ring: number[][], shouldBeCCW: boolean): number[][] {
  const isCCW = signedRingArea(ring) < 0;
  if (isCCW !== shouldBeCCW) {
    return ring.slice().reverse();
  }
  return ring;
}

function normalizeGeometry(geom: any): any {
  if (!geom || !geom.type || !geom.coordinates) return geom;
  if (geom.type === 'Polygon') {
    return {
      type: 'Polygon',
      coordinates: geom.coordinates.map((ring: number[][], idx: number) =>
        rewindRing(ring, idx !== 0)
      ),
    };
  }
  if (geom.type === 'MultiPolygon') {
    return {
      type: 'MultiPolygon',
      coordinates: geom.coordinates.map((poly: number[][][]) =>
        poly.map((ring: number[][], idx: number) => rewindRing(ring, idx !== 0))
      ),
    };
  }
  return geom;
}

// Koordinatların kesinlikle WGS84 coğrafi derece (-180..180, -90..90) olduğunu doğrular
export function isStrictWgs84Feature(feature: any): boolean {
  if (!feature || !feature.geometry || !feature.geometry.coordinates) return false;
  let allValid = true;
  let pointCount = 0;

  function walk(arr: any) {
    if (!allValid) return;
    if (Array.isArray(arr) && arr.length >= 2 && typeof arr[0] === 'number' && typeof arr[1] === 'number') {
      pointCount++;
      const lng = arr[0];
      const lat = arr[1];
      if (Math.abs(lng) > 180 || Math.abs(lat) > 90 || Number.isNaN(lng) || Number.isNaN(lat)) {
        allValid = false;
      }
    } else if (Array.isArray(arr)) {
      for (const item of arr) walk(item);
    }
  }

  walk(feature.geometry.coordinates);
  return allValid && pointCount > 3;
}

function extractGeometryCenter(geometry: any): { lat: number; lng: number } | null {
  if (!geometry?.coordinates) return null;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  let count = 0;

  function walk(arr: any) {
    if (Array.isArray(arr) && arr.length >= 2 && typeof arr[0] === 'number' && typeof arr[1] === 'number') {
      const lng = arr[0];
      const lat = arr[1];
      if (Number.isFinite(lng) && Number.isFinite(lat)) {
        minLng = Math.min(minLng, lng);
        maxLng = Math.max(maxLng, lng);
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
        count++;
      }
    } else if (Array.isArray(arr)) {
      for (const item of arr) walk(item);
    }
  }

  walk(geometry.coordinates);
  if (count === 0) return null;
  return {
    lat: (minLat + maxLat) / 2,
    lng: (minLng + maxLng) / 2,
  };
}

function toFiniteCoord(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

async function loadProvinceFeatures(
  code: string,
  code3: string,
  iso3: string,
  cacheKey: string,
  forceRefresh = false
): Promise<ProvinceFeature[]> {
  const cached = await idbGet<ProvinceFeature[]>('prov-geo-v6-' + cacheKey);
  const hasValidCached = Boolean(
    cached &&
    Array.isArray(cached.payload) &&
    cached.payload.length > 0 &&
    cached.payload.every(isStrictWgs84Feature)
  );
  const isFreshCached = hasValidCached && cached !== null && Date.now() - cached.savedAt < PROVINCE_CACHE_TTL_MS;

  if (!forceRefresh && isFreshCached && cached) {
    provinceGeoMemoryCache.set(cacheKey, cached.payload);
    return cached.payload;
  }

  let rawData: any = null;

  // 1. Önce güncel açık kaynak geoBoundaries (ADM1 WGS84) sınırlarını dene (zorunlu yenilemede tüm ülkeler için)
  const shouldPreferRemoteFirst = forceRefresh || (code !== 'tr' && code3 !== 'TUR');
  if (shouldPreferRemoteFirst && code3) {
    try {
      const directUrl = `https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/${code3}/ADM1/geoBoundaries-${code3}-ADM1_simplified.geojson`;
      rawData = await fetchJsonWithTimeout<any>(directUrl, 7000);
    } catch {
      try {
        const metaUrl = `https://www.geoboundaries.org/api/current/gbOpen/${code3}/ADM1/`;
        const meta = await fetchJsonWithTimeout<{ simplifiedGeometryGeoJSON?: string }>(metaUrl, 4000);
        if (meta?.simplifiedGeometryGeoJSON) {
          rawData = await fetchJsonWithTimeout<any>(meta.simplifiedGeometryGeoJSON, 7000);
        }
      } catch (err) {
        console.debug('geoBoundaries il sınırları alınamadı:', code3, err);
      }
    }
  }

  // 2. Türkiye için hızlı yerel WGS84 yedek/başlangıç veri seti
  if ((!rawData || !Array.isArray(rawData?.features)) && (code === 'tr' || code3 === 'TUR')) {
    try {
      rawData = await fetchJsonWithTimeout<any>('./data/provinces/tr.json', 4000);
    } catch {
      try {
        rawData = await fetchJsonWithTimeout<any>('/data/provinces/tr.json', 4000);
      } catch (err) {
        console.warn('Yerel Türkiye il sınırları yüklenemedi:', err);
      }
    }
  }

  if (!rawData || !Array.isArray(rawData?.features)) {
    if (hasValidCached && cached) {
      provinceGeoMemoryCache.set(cacheKey, cached.payload);
      return cached.payload;
    }
    return [];
  }

  const trMetaByName = new Map(TURKEY_PROVINCES.map((p) => [p.name.toLowerCase(), p]));
  const validFeatures = rawData.features.filter(isStrictWgs84Feature);

  const features: ProvinceFeature[] = validFeatures.map((f: any, idx: number) => {
    const p = f.properties || {};
    const provName = p.shapeName || p.name || p.NAME || `Bölge ${idx + 1}`;
    const trMeta = (code === 'tr' || code3 === 'TUR') ? trMetaByName.get(provName.toLowerCase()) : null;
    const center = extractGeometryCenter(f.geometry);
    const normalizedGeom = normalizeGeometry(f.geometry);
    const lat = toFiniteCoord(p.latitude) ?? trMeta?.lat ?? center?.lat ?? 0;
    const lng = toFiniteCoord(p.longitude) ?? trMeta?.lng ?? center?.lng ?? 0;

    return {
      type: 'Feature' as const,
      id: `prov-${code || code3.toLowerCase()}-${p.shapeISO || p['hc-key'] || p.plate || idx}`,
      isProvinceFeature: true as const,
      geometry: normalizedGeom,
      properties: {
        name: provName,
        countryIso3: code3 || iso3.toUpperCase(),
        countryIso2: code.toUpperCase(),
        type: p.shapeType || p.type || p['type-en'] || (code === 'tr' ? 'İl' : 'İdari Bölge'),
        hcKey: (p.shapeISO || p['hc-key'] || `${code || code3.toLowerCase()}-${idx}`).toLowerCase(),
        lat,
        lng,
        population: trMeta?.population || (p.population ? Number(p.population) : undefined),
        plateCode: trMeta?.plateCode || p.plate || p.shapeISO || p['postal-code'],
        region: trMeta?.region || p.region || p.subregion,
      },
    };
  });

  if (features.length > 0) {
    provinceGeoMemoryCache.set(cacheKey, features);
    await idbSet('prov-geo-v6-' + cacheKey, features);
  }
  return features;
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

  if (!forceRefresh && provinceGeoMemoryCache.has(cacheKey)) {
    return provinceGeoMemoryCache.get(cacheKey)!;
  }

  const existingRequest = !forceRefresh ? inFlightProvinceRequests.get(cacheKey) : undefined;
  if (existingRequest) {
    return existingRequest;
  }

  const request = loadProvinceFeatures(code, code3, iso3, cacheKey, forceRefresh).finally(() => {
    inFlightProvinceRequests.delete(cacheKey);
  });
  inFlightProvinceRequests.set(cacheKey, request);
  return request;
}
