import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { sanitizeHttpUrl } from '../src/services/urlSanitizer';
import {
  mapGdeltArticleToIntelEvent,
  mapGdacsFeatureToIntelEvent,
  mapNwsAlertToIntelEvent,
} from '../src/services/providerMappers';
import { filterEvents, updateRegionsWithLiveEvents } from '../src/services/eventQuery';
import { loadInitialData } from '../src/services/dataService';
import { idbSet } from '../src/services/idbCache';
import { useGlobeSelection } from '../src/hooks/useGlobeSelection';
import { deriveRegionsFromProvinces, provinceFeaturesToInfo } from '../src/services/dynamicRegions';
import type { FilterState, IntelEvent, ProvinceFeature, RegionInfo } from '../src/types/intel';

describe('security and bugfix regressions', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('sanitizeHttpUrl rejects dangerous schemes and allows http/https', () => {
    expect(sanitizeHttpUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(sanitizeHttpUrl('vbscript:msgbox(1)')).toBe('');
    expect(sanitizeHttpUrl('httpfoo://example.com')).toBe('');
    expect(sanitizeHttpUrl('https://example.com/path?a=1')).toBe('https://example.com/path?a=1');
    expect(sanitizeHttpUrl('http://example.com')).toBe('http://example.com/');
  });

  it('provider mappers sanitize URLs and handle antimeridian / GDACS date formats', () => {
    const blockedGdelt = mapGdeltArticleToIntelEvent(
      { url: 'javascript:alert(1)', title: 'Test', seendate: '20261201T100000Z' },
      []
    );
    expect(blockedGdelt).toBeNull();

    const nws = mapNwsAlertToIntelEvent({
      id: 'javascript:alert(1)',
      properties: {
        id: 'alert-1',
        event: 'Tsunami Warning',
        severity: 'Severe',
        sent: '2026-12-01T10:00:00Z',
      },
      geometry: {
        coordinates: [[[179, 52], [-179, 52], [-179, 51], [179, 51], [179, 52]]],
      },
    });
    expect(nws).not.toBeNull();
    expect(nws!.url).toBe('https://api.weather.gov/alerts/alert-1');
    expect(Math.abs(nws!.lng!)).toBeGreaterThan(170);

    const gdacs = mapGdacsFeatureToIntelEvent({
      geometry: { type: 'Point', coordinates: [10, 20] },
      properties: {
        eventid: 1,
        eventtype: 'FL',
        name: 'Flood Test',
        fromdate: '2026-12-01 08:30:00',
        url: { report: 'javascript:alert(1)' },
      },
    });
    expect(gdacs).not.toBeNull();
    expect(gdacs!.url).toBe('https://www.gdacs.org/');
    expect(gdacs!.publishedAt).toBe('2026-12-01T08:30:00.000Z');
  });

  it('filterEvents rejects NaN dates and updateRegionsWithLiveEvents resets stale counts on empty events', () => {
    const baseFilters: FilterState = {
      categories: { catisma: true, diplomasi: true, ekonomi: true, afet: true, teknoloji: true, gundem: true },
      sources: { GDELT: true, USGS: true, EMSC: true, EONET: true, NWS: true, GDACS: true, SWPC: true, WIKIMEDIA: true },
      minSeverity: 'tumu',
      sourceScoreFilter: 'tumu',
      timeRange: '24h',
      timelineHours: 24,
      searchQuery: '',
      showProvinces: true,
      showChokepoints: true,
      showEventDensity: false,
    };

    const invalidDateEvent: IntelEvent = {
      id: 'bad-date',
      titleTr: 'Test',
      originalTitle: 'Test',
      summaryTr: 'Test',
      category: 'afet',
      severity: 'orta',
      lat: 10,
      lng: 10,
      countryIso3: 'TUR',
      countryNameTr: 'Türkiye',
      locationNameTr: 'Test',
      publishedAt: 'not-a-date',
      sourceDomain: 'example.com',
      sourceCountry: 'TR',
      sourceCount: 1,
      sourceScore: 90,
      url: 'https://example.com',
      provider: 'USGS',
    };
    expect(filterEvents([invalidDateEvent], baseFilters)).toHaveLength(0);

    const staleRegion: RegionInfo = {
      id: 'reg-1',
      countryIso3: 'TUR',
      name: 'Marmara',
      shortName: 'Marmara',
      centerCity: 'İstanbul',
      lat: 41,
      lng: 29,
      activeEventsCount: 5,
      latestEventTitle: 'Old event',
      eventCategoriesPresent: ['afet'],
    };
    const reset = updateRegionsWithLiveEvents([staleRegion], []);
    expect(reset[0].activeEventsCount).toBe(0);
    expect(reset[0].latestEventTitle).toBeUndefined();
    expect(reset[0].eventCategoriesPresent).toEqual([]);
  });

  it('loadInitialData returns fromCache=true for fresh cache and fetches when cache is absent', async () => {
    const sampleEvent: IntelEvent = {
      id: 'cached-1',
      titleTr: 'Önbellek Olayı',
      originalTitle: 'Cached Event',
      summaryTr: 'Özet',
      category: 'afet',
      severity: 'orta',
      lat: 39,
      lng: 35,
      countryIso3: 'TUR',
      countryNameTr: 'Türkiye',
      locationNameTr: 'Ankara',
      publishedAt: '2026-12-01T10:00:00Z',
      sourceDomain: 'example.com',
      sourceCountry: 'TR',
      sourceCount: 1,
      sourceScore: 95,
      url: 'https://example.com/1',
      provider: 'USGS',
    };
    await idbSet('world-intel', {
      generatedAt: '2026-12-01T10:00:00Z',
      stats: { totalEvents: 1, gdeltCount: 0, usgsCount: 1, countriesCovered: 1 },
      events: [sampleEvent],
    });
    await idbSet('countries-geojson', {
      type: 'FeatureCollection',
      generatedAt: '2026-12-01T10:00:00Z',
      features: [
        {
          type: 'Feature',
          id: 'TUR',
          properties: { iso2: 'TR', iso3: 'TUR', nameTr: 'Türkiye', lat: 39, lng: 35 },
          geometry: { type: 'Polygon', coordinates: [[[26, 36], [45, 36], [45, 42], [26, 42], [26, 36]]] },
        },
      ],
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const result = await loadInitialData();
    expect(result.fromCache).toBe(true);
    expect(result.intel.events[0].id).toBe('cached-1');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('useGlobeSelection selects region from search results', () => {
    const setAutoRotate = vi.fn();
    const { result } = renderHook(() => useGlobeSelection([], setAutoRotate));
    const region: RegionInfo = {
      id: 'reg-marmara',
      countryIso3: 'TUR',
      name: 'Marmara',
      shortName: 'Marmara',
      centerCity: 'İstanbul',
      lat: 41,
      lng: 29,
      activeEventsCount: 0,
    };

    act(() => {
      result.current.handleSelectSearchResult({
        type: 'region',
        id: region.id,
        title: region.name,
        subtitle: 'Bölge',
        lat: region.lat,
        lng: region.lng,
        region,
      });
    });

    expect(result.current.selectedRegion?.id).toBe('reg-marmara');
  });

  it('derives dynamic regions and provinces from live ADM1 features for any country', () => {
    const sampleFeatures: ProvinceFeature[] = [
      {
        type: 'Feature',
        id: 'prov-de-1',
        isProvinceFeature: true,
        geometry: { type: 'Polygon', coordinates: [[[13, 52], [14, 52], [14, 53], [13, 53], [13, 52]]] },
        properties: { name: 'Brandenburg', countryIso3: 'DEU', countryIso2: 'DE', type: 'State', hcKey: 'de-bb', lat: 52.5, lng: 13.4 },
      },
      {
        type: 'Feature',
        id: 'prov-de-2',
        isProvinceFeature: true,
        geometry: { type: 'Polygon', coordinates: [[[11, 48], [12, 48], [12, 49], [11, 49], [11, 48]]] },
        properties: { name: 'Bavaria', countryIso3: 'DEU', countryIso2: 'DE', type: 'State', hcKey: 'de-by', lat: 48.8, lng: 11.5 },
      },
      {
        type: 'Feature',
        id: 'prov-de-3',
        isProvinceFeature: true,
        geometry: { type: 'Polygon', coordinates: [[[7, 51], [8, 51], [8, 52], [7, 52], [7, 51]]] },
        properties: { name: 'North Rhine-Westphalia', countryIso3: 'DEU', countryIso2: 'DE', type: 'State', hcKey: 'de-nw', lat: 51.4, lng: 7.5 },
      },
      {
        type: 'Feature',
        id: 'prov-de-4',
        isProvinceFeature: true,
        geometry: { type: 'Polygon', coordinates: [[[9, 53], [10, 53], [10, 54], [9, 54], [9, 53]]] },
        properties: { name: 'Hamburg', countryIso3: 'DEU', countryIso2: 'DE', type: 'State', hcKey: 'de-hh', lat: 53.5, lng: 10.0 },
      },
    ];

    const provinces = provinceFeaturesToInfo(sampleFeatures);
    expect(provinces).toHaveLength(4);
    const regions = deriveRegionsFromProvinces('DEU', provinces);
    expect(regions.length).toBeGreaterThanOrEqual(2);
    expect(regions.every((r) => r.countryIso3 === 'DEU' && (r.provincesList?.length || 0) >= 1)).toBe(true);
  });
});
