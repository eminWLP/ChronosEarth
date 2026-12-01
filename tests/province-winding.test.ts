import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchCountryProvincesGeo } from '../src/services/provinceGeoService';

function signedRingArea(ring: number[][]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const p1 = ring[i];
    const p2 = ring[i + 1];
    if (p1 && p2) {
      sum += (p2[0] - p1[0]) * (p2[1] + p1[1]);
    }
  }
  return sum;
}

describe('provinceGeoService spherical winding normalization', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rewinds RFC 7946 CCW exterior rings to CW for ThreeGlobe/d3-geo without inverting the globe', async () => {
    // RFC 7946 CCW outer ring (negative signedRingArea) + CW hole (positive signedRingArea)
    const rfc7946CcwOuter = [
      [28, 38],
      [30, 38],
      [30, 40],
      [28, 40],
      [28, 38],
    ];
    const rfc7946CwHole = [
      [28.5, 38.5],
      [28.5, 39.5],
      [29.5, 39.5],
      [29.5, 38.5],
      [28.5, 38.5],
    ];

    expect(signedRingArea(rfc7946CcwOuter)).toBeLessThan(0);
    expect(signedRingArea(rfc7946CwHole)).toBeGreaterThan(0);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { shapeName: 'TestProvince', shapeISO: 'XX-01' },
              geometry: {
                type: 'Polygon',
                coordinates: [rfc7946CcwOuter, rfc7946CwHole],
              },
            },
          ],
        }),
      }))
    );

    const features = await fetchCountryProvincesGeo('xx', 'XXX', { forceRefresh: true });
    expect(features).toHaveLength(1);
    const [outerRing, holeRing] = features[0].geometry.coordinates as number[][][];

    // ThreeGlobe / d3-geo expects CW outer ring (signedRingArea > 0) and CCW hole (signedRingArea < 0)
    expect(signedRingArea(outerRing)).toBeGreaterThan(0);
    expect(signedRingArea(holeRing)).toBeLessThan(0);
  });
});
