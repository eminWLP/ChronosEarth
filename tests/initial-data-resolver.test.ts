import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { resolveInitialData } from '../src/services/initialDataResolver';
import type { CountryGeoCollection, WorldIntelPayload } from '../src/types/intel';

const event = {
  id: 'live',
  titleTr: 'Olay',
  originalTitle: 'Event',
  summaryTr: 'Özet',
  category: 'afet',
  severity: 'orta',
  provider: 'USGS',
  lat: 40,
  lng: 30,
  publishedAt: '2026-11-23T10:00:00Z',
  sourceScore: 90,
};
const intel = (events: unknown[]) => ({ generatedAt: '2026-11-23T10:00:00Z', stats: { totalEvents: 0, gdeltCount: 0, usgsCount: 0, countriesCovered: 0 }, events } as WorldIntelPayload);
const country = (id: string, coordinates = [[[-1, -1], [1, -1], [1, 1], [-1, -1]]]) => ({
  type: 'Feature',
  id,
  properties: { iso2: 'TR', iso3: 'TUR', nameTr: 'Türkiye', lat: 39, lng: 35 },
  geometry: { type: 'Polygon', coordinates },
});
const countries = (features: unknown[]) => ({
  type: 'FeatureCollection' as const,
  generatedAt: '2026-11-23T10:00:00Z',
  features: features as CountryGeoCollection['features'],
});
const emergency = intel([]);

describe('initial data resolver', () => {
  it('a failed bundled feed does not prevent valid fallback and geography from loading', () => {
    const result = resolveInitialData(null, intel([event]), countries([country('country')]), null, null, emergency);
    expect(result.intel.events[0].id).toBe('live');
    expect(result.countries.features).toHaveLength(1);
    expect(result.intelFromCache).toBe(false);
  });

  it('cached data survives failed local fetches and stays marked as cached', () => {
    const result = resolveInitialData(null, null, null, intel([event]), countries([country('cached')]), emergency);
    expect(result.intel.events[0].id).toBe('live');
    expect(result.countries.features[0].id).toBe('cached');
    expect(result.intelFromCache).toBe(true);
  });

  it('fully offline startup resolves to an honest empty payload instead of hanging', () => {
    const result = resolveInitialData(null, null, null, null, null, emergency);
    expect(result.intel.events).toEqual([]);
    expect(result.countries.features).toEqual([]);
    expect(result.intelFromCache).toBe(false);
  });

  it('local feed fetches fail independently so one broken file cannot reject app startup', () => {
    const dataService = fs.readFileSync(path.resolve(process.cwd(), 'src/services/dataService.ts'), 'utf8');
    expect(dataService).toMatch(
      /Promise\.allSettled\(\[\s*fetchJsonWithTimeout<WorldIntelPayload>\('\.\/data\/world-intel\.json'/
    );
    expect(dataService).toMatch(/resolveInitialData\(/);
  });

  it('malformed local resources are rejected while valid cache data is retained', () => {
    const result = resolveInitialData(
      { events: 'wrong-shape' },
      { events: [] },
      { features: 'wrong-shape' },
      intel([event]),
      null,
      emergency
    );
    expect(result.intel.events[0].id).toBe('live');
    expect(result.countries.features).toEqual([]);
  });

  it('the actual bundled world and country datasets survive startup validation', () => {
    const world = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'public/data/world-intel.json'), 'utf8')
    ) as { events: unknown[] };
    const geo = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'public/data/countries.json'), 'utf8')
    ) as { features: unknown[] };
    const result = resolveInitialData(world, null, geo, null, null, emergency);
    expect(result.intel.events).toHaveLength(world.events.length);
    expect(result.countries.features).toHaveLength(geo.features.length);
    expect(result.intel.events.length).toBeGreaterThan(0);
    expect(result.countries.features.length).toBeGreaterThan(150);
  });

  it('invalid individual records are ignored without discarding valid world data', () => {
    const result = resolveInitialData(
      intel([event, null, { ...event, id: 3 }, { ...event, lat: 200 }]),
      null,
      null,
      null,
      null,
      emergency
    );
    expect(result.intel.events.map(({ id }) => id)).toEqual(['live']);
  });

  it('country polygons with malformed or out-of-range coordinates are skipped', () => {
    const invalid = country('invalid', [[[0, 0], [190, 0], [1, 1], [0, 0]]]);
    const result = resolveInitialData(null, null, countries([country('valid'), invalid]), null, null, emergency);
    expect(result.countries.features.map(({ id }) => id)).toEqual(['valid']);
  });
});
