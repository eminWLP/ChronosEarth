import { describe, expect, it } from 'vitest';
import {
  deduplicateSeismicEvents,
  hashStableId,
  mapEmscFeatureToIntelEvent,
  mapGdeltArticleToIntelEvent,
  mapUsgsFeatureToIntelEvent,
} from '../src/services/providerMappers';

const findTur = () => ({ iso3: 'TUR', nameTr: 'Türkiye' });

describe('providerMappers (USGS, EMSC, GDELT, dedup)', () => {
  it('generates deterministic non-colliding FNV-1a IDs for Unicode URLs', () => {
    const a = hashStableId('https://example.com/haber/türkiye-1');
    const b = hashStableId('https://example.com/haber/türkiye-2');
    expect(a).toHaveLength(16);
    expect(a).toBe(hashStableId('https://example.com/haber/türkiye-1'));
    expect(a).not.toBe(b);
  });

  it('maps valid EMSC FDSN feature with CC BY 4.0 attribution and exact coordinates', () => {
    const ev = mapEmscFeatureToIntelEvent(
      {
        id: '20261126_0000269',
        geometry: { type: 'Point', coordinates: [27.9833, 39.207, -14.6] },
        properties: {
          unid: '20261126_0000269',
          time: '2026-11-26T14:22:00Z',
          flynn_region: 'WESTERN TURKEY',
          mag: 4.9,
          depth: 14.6,
          auth: 'KOERI',
        },
      },
      findTur,
    );

    expect(ev).not.toBeNull();
    expect(ev?.provider).toBe('EMSC');
    expect(ev?.severity).toBe('yuksek');
    expect(ev?.depthKm).toBe(14.6);
    expect(ev?.locationPrecision).toBe('exact');
    expect(ev?.sourceName).toContain('CC BY 4.0');
    expect(ev?.url).toContain('20261126_0000269');
  });

  it('rejects EMSC feature with missing timestamp or out-of-range coordinates', () => {
    expect(
      mapEmscFeatureToIntelEvent(
        {
          geometry: { type: 'Point', coordinates: [200, 39, -10] },
          properties: { time: '2026-11-26T14:22:00Z', mag: 4.0 },
        },
        findTur,
      ),
    ).toBeNull();

    expect(
      mapEmscFeatureToIntelEvent(
        {
          geometry: { type: 'Point', coordinates: [28, 39, -10] },
          properties: { time: 'invalid-date', mag: 4.0 },
        },
        findTur,
      ),
    ).toBeNull();
  });

  it('deduplicates EMSC quake matching USGS in time/distance/magnitude while keeping unique EMSC quakes', () => {
    const usgs = mapUsgsFeatureToIntelEvent(
      {
        id: 'us1000',
        geometry: { coordinates: [28.0, 39.2, 12] },
        properties: {
          mag: 5.0,
          place: '10 km N of Manisa, Turkey',
          time: Date.parse('2026-11-26T14:22:10Z'),
          status: 'reviewed',
          tsunami: 0,
          url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us1000',
        },
      },
      findTur,
    )!;

    const duplicateEmsc = mapEmscFeatureToIntelEvent(
      {
        id: 'emsc-dup',
        geometry: { coordinates: [28.05, 39.22, -14] },
        properties: { time: '2026-11-26T14:22:00Z', mag: 4.9, flynn_region: 'WESTERN TURKEY', unid: 'emsc-dup' },
      },
      findTur,
    )!;

    const uniqueEmsc = mapEmscFeatureToIntelEvent(
      {
        id: 'emsc-uniq',
        geometry: { coordinates: [14.5, 37.6, -8] },
        properties: { time: '2026-11-26T12:00:00Z', mag: 3.3, flynn_region: 'SICILY, ITALY', unid: 'emsc-uniq' },
      },
      () => ({ iso3: 'ITA', nameTr: 'İtalya' }),
    )!;

    const deduped = deduplicateSeismicEvents([usgs], [duplicateEmsc, uniqueEmsc]);
    expect(deduped).toHaveLength(1);
    expect(deduped[0]?.id).toBe('emsc-emsc-uniq');
  });

  it('maps GDELT article without assigning event coordinates', () => {
    const gdelt = mapGdeltArticleToIntelEvent(
      {
        url: 'https://reuters.com/world/turkey-diplomacy-summit',
        title: 'Turkey hosts regional diplomacy summit',
        seendate: '20261126T120000Z',
        domain: 'reuters.com',
        sourcecountry: 'United Kingdom',
      },
      [{ nameEn: 'Turkey', nameTr: 'Türkiye' }],
    );

    expect(gdelt).not.toBeNull();
    expect(gdelt?.lat).toBeNull();
    expect(gdelt?.lng).toBeNull();
    expect(gdelt?.locationPrecision).toBe('title-mention');
    expect(gdelt?.countryIso3).toBeNull();
    expect(gdelt?.sourceScore).toBe(94);
  });
});
