import type { GeoPolygonGeometry } from '../types/intel';

export function signedRingArea(ring: number[][]): number {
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
export function rewindRing(ring: number[][], shouldBeCCW: boolean): number[][] {
  const isCCW = signedRingArea(ring) < 0;
  if (isCCW !== shouldBeCCW) {
    return ring.slice().reverse();
  }
  return ring;
}

export function normalizeGeometryForGlobe(geom: GeoPolygonGeometry | { type?: string; coordinates?: unknown }): GeoPolygonGeometry {
  if (!geom || !geom.type || !geom.coordinates) {
    return geom as GeoPolygonGeometry;
  }
  if (geom.type === 'Polygon') {
    const coords = geom.coordinates as number[][][];
    return {
      type: 'Polygon',
      coordinates: coords.map((ring, idx) => rewindRing(ring, idx !== 0)),
    };
  }
  if (geom.type === 'MultiPolygon') {
    const coords = geom.coordinates as number[][][][];
    return {
      type: 'MultiPolygon',
      coordinates: coords.map((poly) =>
        poly.map((ring, idx) => rewindRing(ring, idx !== 0))
      ),
    };
  }
  return geom as GeoPolygonGeometry;
}

// Koordinatların kesinlikle WGS84 coğrafi derece (-180..180, -90..90) olduğunu doğrular
export function isStrictWgs84Feature(feature: unknown): boolean {
  const feat = feature as { geometry?: { coordinates?: unknown } } | null | undefined;
  if (!feat?.geometry?.coordinates) return false;
  let allValid = true;
  let pointCount = 0;

  function walk(arr: unknown) {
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

  walk(feat.geometry.coordinates);
  return allValid && pointCount > 3;
}

export function extractGeometryCenter(geometry: unknown): { lat: number; lng: number } | null {
  const geom = geometry as { coordinates?: unknown } | null | undefined;
  if (!geom?.coordinates) return null;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let sumSinLng = 0;
  let sumCosLng = 0;
  let count = 0;

  function walk(arr: unknown) {
    if (Array.isArray(arr) && arr.length >= 2 && typeof arr[0] === 'number' && typeof arr[1] === 'number') {
      const lng = arr[0];
      const lat = arr[1];
      if (Number.isFinite(lng) && Number.isFinite(lat)) {
        const rad = (lng * Math.PI) / 180;
        sumSinLng += Math.sin(rad);
        sumCosLng += Math.cos(rad);
        minLat = Math.min(minLat, lat);
        maxLat = Math.max(maxLat, lat);
        count++;
      }
    } else if (Array.isArray(arr)) {
      for (const item of arr) walk(item);
    }
  }

  walk(geom.coordinates);
  if (count === 0) return null;
  const meanLng = (Math.atan2(sumSinLng / count, sumCosLng / count) * 180) / Math.PI;
  return {
    lat: (minLat + maxLat) / 2,
    lng: Number.isFinite(meanLng) ? meanLng : 0,
  };
}

export function toFiniteCoord(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}
