import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchCountryDistrictsGeo } from '../src/services/districtGeoService';
import { fetchDisputedAreasGeo, mapDisputedGeoFeature } from '../src/services/disputedGeoService';
import { signedRingArea } from '../src/services/geoWinding';
import { getGlobePolygonFeatures } from '../src/services/globePolygons';
import {
  getPolygonAltitude,
  getPolygonCapColor,
  getPolygonStrokeColor,
  type PolygonStyleContext,
} from '../src/services/globePolygonStyles';

const SAMPLE_CCW_RING = [
  [34, 39],
  [35, 39],
  [35, 40],
  [34, 40],
  [34, 39],
];

describe('ADM2 districts & Natural Earth disputed areas layers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normalizes ADM2 district polygons to CW outer ring and extracts metadata', async () => {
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
              properties: { shapeName: 'Çankaya', shapeID: 'TUR-ADM2-01', shapeType: 'ADM2' },
              geometry: { type: 'Polygon', coordinates: [SAMPLE_CCW_RING] },
            },
          ],
        }),
      }))
    );

    const districts = await fetchCountryDistrictsGeo('tr', 'TUR', { forceRefresh: true });
    expect(districts).toHaveLength(1);
    expect(districts[0].isDistrictFeature).toBe(true);
    expect(districts[0].properties.name).toBe('Çankaya');
    expect(districts[0].properties.countryIso3).toBe('TUR');
    const [outer] = districts[0].geometry.coordinates as number[][][];
    expect(signedRingArea(outer)).toBeGreaterThan(0);
  });

  it('maps and caches Natural Earth disputed areas with administering country and claim note', async () => {
    const mapped = mapDisputedGeoFeature(
      {
        properties: {
          NAME: 'India',
          NAME_TR: 'Keşmir',
          ADMIN: 'India',
          ADM0_A3: 'IND',
          SOVEREIGNT: 'India',
          BRK_NAME: 'Jammu and Kashmir',
          NOTE_BRK: 'Admin. by India; Claimed by Pakistan',
          TYPE: 'Disputed',
        },
        geometry: { type: 'Polygon', coordinates: [SAMPLE_CCW_RING] },
      },
      0
    );

    expect(mapped.isDisputedAreaFeature).toBe(true);
    expect(mapped.properties.nameTr).toBe('Keşmir');
    expect(mapped.properties.administeringCountry).toBe('India');
    expect(mapped.properties.note).toContain('Claimed by Pakistan');
    const [outer] = mapped.geometry.coordinates as number[][][];
    expect(signedRingArea(outer)).toBeGreaterThan(0);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          type: 'FeatureCollection',
          features: [
            {
              properties: {
                NAME_TR: 'Keşmir',
                ADMIN: 'India',
                ADM0_A3: 'IND',
                NOTE_BRK: 'Admin. by India; Claimed by Pakistan',
              },
              geometry: { type: 'Polygon', coordinates: [SAMPLE_CCW_RING] },
            },
          ],
        }),
      }))
    );

    const areas = await fetchDisputedAreasGeo({ forceRefresh: true });
    expect(areas).toHaveLength(1);
    expect(areas[0].properties.nameTr).toBe('Keşmir');
  });

  it('includes districts and disputed areas in globe polygon layers with distinct styles', () => {
    const disputed = mapDisputedGeoFeature(
      {
        properties: { NAME_TR: 'Test Bölge', ADMIN: 'Country A', NOTE_BRK: 'Admin. by A; Claimed by B' },
        geometry: { type: 'Polygon', coordinates: [SAMPLE_CCW_RING] },
      },
      1
    );

    const layers = getGlobePolygonFeatures([], [], false, null, [], false, [disputed], true);
    expect(layers).toHaveLength(1);

    const ctx: PolygonStyleContext = {
      selectedCountryIso3: null,
      hoveredCountryIso3: null,
      selectedProvinceId: null,
      hoveredProvinceId: null,
      selectedDisputedAreaId: disputed.id,
      hoveredDisputedAreaId: null,
      viewMode: 'satellite',
      showCountryChoropleth: false,
      countryActivityCounts: new Map(),
      maxCountryActivity: 0,
    };

    expect(getPolygonAltitude(disputed, ctx)).toBeGreaterThan(0.02);
    expect(getPolygonCapColor(disputed, ctx)).toContain('245, 158, 11');
    expect(getPolygonStrokeColor(disputed, ctx)).toBe('#fef08a');
  });
});
