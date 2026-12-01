import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { getCachedSourceHealth, refreshLiveData } from '../src/services/dataService';
import type { CountryIntel, DataSourceId, IntelEvent, WorldIntelPayload } from '../src/types/intel';

const BASE_TIME = new Date('2026-11-26T12:00:00.000Z');

const sampleCountries: CountryIntel[] = [
  {
    iso2: 'TR',
    iso3: 'TUR',
    numericCode: '792',
    nameEn: 'Turkey',
    nameTr: 'Türkiye',
    officialNameTr: 'Türkiye Cumhuriyeti',
    capitalTr: 'Ankara',
    regionTr: 'Asya',
    subregionTr: 'Batı Asya',
    lat: 39,
    lng: 35,
    population: 85_000_000,
    areaKm2: 783_562,
    governmentFormTr: 'Cumhuriyet',
    headOfState: null,
    headOfGovernment: null,
    flagUrl: '',
    wikidataId: 'Q43',
  },
];

function makeEvent(id: string, provider: IntelEvent['provider'], publishedAt = BASE_TIME.toISOString()): IntelEvent {
  return {
    id,
    titleTr: `Event ${id}`,
    originalTitle: `Event ${id}`,
    summaryTr: `Summary ${id}`,
    category: 'afet',
    severity: 'orta',
    lat: 39,
    lng: 35,
    countryIso3: 'TUR',
    countryNameTr: 'Türkiye',
    locationNameTr: 'Ankara',
    publishedAt,
    sourceDomain: 'example.org',
    sourceCountry: 'Türkiye',
    sourceCount: 1,
    sourceScore: 90,
    url: 'https://example.org',
    provider,
    locationPrecision: 'exact',
  };
}

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function emptyPayload(events: IntelEvent[] = []): WorldIntelPayload {
  return {
    generatedAt: BASE_TIME.toISOString(),
    stats: { totalEvents: events.length, gdeltCount: 0, usgsCount: 0, countriesCovered: 0 },
    events,
  };
}

function validProviderPayload(provider: DataSourceId): unknown {
  switch (provider) {
    case 'USGS':
      return {
        features: [
          {
            id: 'eq-1',
            geometry: { coordinates: [35.1, 39.2, 10] },
            properties: {
              mag: 5.1,
              place: '10 km N of Ankara',
              time: BASE_TIME.getTime(),
              status: 'reviewed',
              tsunami: 0,
              url: 'https://earthquake.usgs.gov/earthquakes/eventpage/eq-1',
            },
          },
        ],
      };
    case 'EMSC':
      return {
        type: 'FeatureCollection',
        features: [
          {
            id: 'emsc-1',
            geometry: { type: 'Point', coordinates: [27.14, 38.42, -12] },
            properties: {
              unid: 'emsc-izmir-1',
              time: '2026-11-26T11:45:00Z',
              mag: 4.3,
              depth: 12,
              flynn_region: 'WESTERN TURKEY',
              auth: 'EMSC',
            },
          },
        ],
      };
    case 'GDELT':
      return {
        articles: [
          {
            url: 'https://reuters.com/world/1',
            title: 'Summit talks held in Turkey',
            seendate: '20261126T115000Z',
            domain: 'reuters.com',
            sourcecountry: 'United Kingdom',
          },
        ],
      };
    case 'EONET':
      return {
        events: [
          {
            id: 'EONET_1',
            title: 'Wildfire A',
            categories: [{ title: 'Wildfires' }],
            geometry: [{ type: 'Point', coordinates: [30, 40], date: '2026-11-26T11:00:00Z' }],
          },
        ],
      };
    case 'NWS':
      return {
        features: [
          {
            id: 'https://api.weather.gov/alerts/nws-1',
            properties: {
              id: 'nws-1',
              event: 'Flood Warning',
              severity: 'Severe',
              areaDesc: 'Test County',
              sent: '2026-11-26T11:30:00Z',
            },
            geometry: { type: 'Polygon', coordinates: [[[-100, 30], [-98, 30], [-98, 32], [-100, 32], [-100, 30]]] },
          },
        ],
      };
    case 'GDACS':
      return {
        type: 'FeatureCollection',
        features: [
          {
            geometry: { type: 'Point', coordinates: [15, 45] },
            properties: {
              eventtype: 'FL',
              eventid: 99,
              episodeid: 1,
              name: 'Basin Flood',
              alertlevel: 'Orange',
              todate: '2026-11-26T10:00:00',
            },
          },
        ],
      };
    case 'SWPC':
      return [
        {
          product_id: 'EF3A',
          issue_datetime: '2026-11-26 11:00:00.000',
          message: 'Space Weather Message Code: ALTEF3\r\nSerial Number: 3781\r\nALERT: Electron 2MeV Integral Flux',
        },
      ];
    case 'WIKIMEDIA':
      return {
        news: [
          {
            story: '<!--Nov 26-->Summit talks conclude in Geneva.',
            links: [
              {
                timestamp: '2026-11-26T10:00:00Z',
                content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Geneva' } },
              },
            ],
          },
        ],
      };
  }
}

function emptyProviderPayload(provider: DataSourceId): unknown {
  switch (provider) {
    case 'USGS':
    case 'EMSC':
    case 'NWS':
      return { features: [] };
    case 'GDELT':
      return { articles: [] };
    case 'EONET':
      return { events: [] };
    case 'GDACS':
      return { type: 'FeatureCollection', features: [] };
    case 'SWPC':
      return [];
    case 'WIKIMEDIA':
      return { news: [] };
  }
}

function invalidBoundaryPayload(provider: DataSourceId): unknown {
  switch (provider) {
    case 'USGS':
      return {
        features: [
          {
            id: 'eq-bad-coords',
            geometry: { coordinates: [220, 39.2, 10] },
            properties: { mag: 4.1, place: 'Invalid', time: BASE_TIME.getTime(), status: 'reviewed', tsunami: 0, url: 'https://example.org' },
          },
          {
            id: 'eq-bad-time',
            geometry: { coordinates: [35.1, 39.2, 10] },
            properties: { mag: 4.1, place: 'No time', time: Number.NaN, status: 'reviewed', tsunami: 0, url: 'https://example.org' },
          },
        ],
      };
    case 'EMSC':
      return {
        type: 'FeatureCollection',
        features: [
          {
            id: 'emsc-bad',
            geometry: { type: 'Point', coordinates: [27.14, 95.0, -10] },
            properties: { unid: 'emsc-bad', time: 'not-a-date', mag: 4.0, depth: 10, flynn_region: 'NOWHERE' },
          },
        ],
      };
    case 'GDELT':
      return {
        articles: [
          { url: 'https://reuters.com/undated', title: 'Undated headline should be skipped' },
          { url: 'https://reuters.com/bad-date', title: 'Bad date', seendate: 'invalid-date' },
        ],
      };
    case 'EONET':
      return {
        events: [
          {
            id: 'EONET_BAD',
            title: 'Bad EONET',
            categories: [{ title: 'Wildfires' }],
            geometry: [{ type: 'Point', coordinates: [195, 40], date: 'invalid-date' }],
          },
        ],
      };
    case 'NWS':
      return {
        features: [
          {
            id: 'nws-bad',
            properties: { id: 'nws-bad', event: 'Flood Warning', severity: 'Severe', areaDesc: 'Nowhere', sent: 'invalid-date' },
            geometry: null,
          },
        ],
      };
    case 'GDACS':
      return {
        type: 'FeatureCollection',
        features: [
          {
            geometry: { type: 'Point', coordinates: [15, 45] },
            properties: { eventtype: 'FL', eventid: 101, episodeid: 1, name: 'Undated Flood', alertlevel: 'Orange', todate: 'invalid' },
          },
        ],
      };
    case 'SWPC':
      return [{ product_id: 'EF3A', issue_datetime: 'invalid-date', message: 'Bad alert' }];
    case 'WIKIMEDIA':
      return { news: [{ story: '   ', links: [] }] };
  }
}

function matchProviderFromUrl(url: string): DataSourceId {
  if (url.includes('earthquake.usgs.gov')) return 'USGS';
  if (url.includes('seismicportal.eu')) return 'EMSC';
  if (url.includes('api.gdeltproject.org')) return 'GDELT';
  if (url.includes('eonet.gsfc.nasa.gov')) return 'EONET';
  if (url.includes('api.weather.gov')) return 'NWS';
  if (url.includes('gdacs.org')) return 'GDACS';
  if (url.includes('services.swpc.noaa.gov')) return 'SWPC';
  if (url.includes('api.wikimedia.org')) return 'WIKIMEDIA';
  throw new Error(`Unexpected URL: ${url}`);
}

const PROVIDER_CASES: Array<{ provider: DataSourceId; ttlMs: number; urlMatch: string }> = [
  { provider: 'USGS', ttlMs: 60_000, urlMatch: 'earthquake.usgs.gov' },
  { provider: 'EMSC', ttlMs: 90_000, urlMatch: 'seismicportal.eu' },
  { provider: 'GDELT', ttlMs: 5 * 60_000, urlMatch: 'api.gdeltproject.org' },
  { provider: 'EONET', ttlMs: 15 * 60_000, urlMatch: 'eonet.gsfc.nasa.gov' },
  { provider: 'NWS', ttlMs: 10 * 60_000, urlMatch: 'api.weather.gov' },
  { provider: 'GDACS', ttlMs: 6 * 60_000, urlMatch: 'gdacs.org' },
  { provider: 'SWPC', ttlMs: 15 * 60_000, urlMatch: 'services.swpc.noaa.gov' },
  { provider: 'WIKIMEDIA', ttlMs: 30 * 60_000, urlMatch: 'api.wikimedia.org' },
];

describe('refreshLiveData (live providers, TTL, errors & IndexedDB cache)', () => {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', new IDBFactory());
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(BASE_TIME);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('fetches all 6 providers on cold start and respects source TTLs on subsequent calls', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const provider = matchProviderFromUrl(String(input));
      return jsonResponse(validProviderPayload(provider));
    });
    vi.stubGlobal('fetch', fetchMock);

    const first = await refreshLiveData(emptyPayload(), sampleCountries);

    expect(fetchMock).toHaveBeenCalledTimes(8);
    expect(first.updatedUsgsCount).toBe(1);
    expect(first.updatedEmscCount).toBe(1);
    expect(first.updatedGdeltCount).toBe(1);
    expect(first.updatedEonetCount).toBe(1);
    expect(first.updatedNwsCount).toBe(1);
    expect(first.updatedGdacsCount).toBe(1);
    expect(first.updatedSwpcCount).toBe(1);
    expect(first.updatedWikimediaCount).toBe(1);
    expect(first.sources.every((s) => s.status === 'online')).toBe(true);

    const gdeltEvent = first.intel.events.find((e) => e.provider === 'GDELT');
    expect(gdeltEvent?.lat).toBeNull();
    expect(gdeltEvent?.locationPrecision).toBe('title-mention');

    const healthTimes = await getCachedSourceHealth();
    expect(healthTimes?.USGS).toBe(BASE_TIME.toISOString());
    expect(healthTimes?.EMSC).toBe(BASE_TIME.toISOString());

    // 30s: all sources within TTL -> 0 network calls
    vi.advanceTimersByTime(30_000);
    fetchMock.mockClear();
    const second = await refreshLiveData(first.intel, sampleCountries);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(second.intel.events).toHaveLength(8);

    // +35s (65s total): only USGS (60s TTL) is due; EMSC (90s TTL) stays cached
    vi.advanceTimersByTime(35_000);
    fetchMock.mockClear();
    await refreshLiveData(first.intel, sampleCountries);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('earthquake.usgs.gov');

    // +30s (95s total): EMSC (90s TTL) is now due
    vi.advanceTimersByTime(30_000);
    fetchMock.mockClear();
    await refreshLiveData(first.intel, sampleCountries);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('seismicportal.eu');
  });

  it('preserves previous events and marks source stale on HTTP, network, or malformed responses', async () => {
    const existingUsgs = makeEvent('usgs-old', 'USGS');
    const existingEmsc = makeEvent('emsc-old', 'EMSC');
    const existingGdelt = makeEvent('gdelt-old', 'GDELT');
    const existingEonet = makeEvent('eonet-old', 'EONET');

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const provider = matchProviderFromUrl(String(input));
      if (provider === 'USGS') return jsonResponse({ error: 'unavailable' }, 503);
      if (provider === 'EMSC') return jsonResponse({ error: 'rate limit' }, 429, { 'Retry-After': '30' });
      if (provider === 'GDELT') throw new TypeError('Failed to fetch');
      if (provider === 'EONET') return jsonResponse({ unexpectedShape: true });
      return jsonResponse(emptyProviderPayload(provider));
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await refreshLiveData(
      emptyPayload([existingUsgs, existingEmsc, existingGdelt, existingEonet]),
      sampleCountries
    );

    expect(result.intel.events.map((e) => e.id).sort()).toEqual([
      'emsc-old',
      'eonet-old',
      'gdelt-old',
      'usgs-old',
    ]);

    const usgsHealth = result.sources.find((s) => s.id === 'USGS');
    const emscHealth = result.sources.find((s) => s.id === 'EMSC');
    const gdeltHealth = result.sources.find((s) => s.id === 'GDELT');
    const eonetHealth = result.sources.find((s) => s.id === 'EONET');
    const nwsHealth = result.sources.find((s) => s.id === 'NWS');

    expect(usgsHealth?.status).toBe('stale');
    expect(usgsHealth?.detail).toContain('HTTP 503');
    expect(usgsHealth?.updatedAt).toBeNull();

    expect(emscHealth?.status).toBe('stale');
    expect(emscHealth?.detail).toContain('429');
    expect(emscHealth?.updatedAt).toBeNull();

    expect(gdeltHealth?.status).toBe('stale');
    expect(gdeltHealth?.detail).toContain('CORS dahil');
    expect(gdeltHealth?.updatedAt).toBeNull();

    expect(eonetHealth?.status).toBe('stale');
    expect(eonetHealth?.detail).toContain('yanıt biçimi beklenenden farklı');
    expect(eonetHealth?.updatedAt).toBeNull();

    expect(nwsHealth?.status).toBe('online');
    expect(nwsHealth?.updatedAt).toBe(BASE_TIME.toISOString());
  });

  describe.each(PROVIDER_CASES)('isolated provider scenarios: $provider', ({ provider, ttlMs, urlMatch }) => {
    it('loads valid records, clears stale records on valid empty response, and rejects malformed/timeout/boundary cases', async () => {
      // 1. Cold start success
      const fetchSuccess = vi.fn(async (input: RequestInfo | URL) => {
        const p = matchProviderFromUrl(String(input));
        return jsonResponse(p === provider ? validProviderPayload(p) : emptyProviderPayload(p));
      });
      vi.stubGlobal('fetch', fetchSuccess);

      const okRes = await refreshLiveData(emptyPayload(), sampleCountries);
      const okEvents = okRes.intel.events.filter((e) => e.provider === provider);
      expect(okEvents).toHaveLength(1);
      expect(okRes.sources.find((s) => s.id === provider)?.status).toBe('online');

      // 2. Within this provider's TTL -> this provider is NOT fetched again
      vi.advanceTimersByTime(ttlMs - 5_000);
      fetchSuccess.mockClear();
      await refreshLiveData(okRes.intel, sampleCountries);
      expect(fetchSuccess.mock.calls.some((c) => String(c[0]).includes(urlMatch))).toBe(false);

      // 3. Past TTL + malformed response -> preserves previous event and marks stale
      vi.advanceTimersByTime(10_000);
      const fetchMalformed = vi.fn(async (input: RequestInfo | URL) => {
        const p = matchProviderFromUrl(String(input));
        if (p === provider) return jsonResponse({ malformed: true });
        return jsonResponse(emptyProviderPayload(p));
      });
      vi.stubGlobal('fetch', fetchMalformed);

      const malformedRes = await refreshLiveData(okRes.intel, sampleCountries);
      expect(fetchMalformed.mock.calls.some((c) => String(c[0]).includes(urlMatch))).toBe(true);
      expect(malformedRes.intel.events.filter((e) => e.provider === provider)).toHaveLength(1);
      expect(malformedRes.sources.find((s) => s.id === provider)?.status).toBe('stale');

      // 4. Timeout / AbortError -> preserves previous event and reports timeout
      const fetchTimeout = vi.fn(async (input: RequestInfo | URL) => {
        const p = matchProviderFromUrl(String(input));
        if (p === provider) {
          throw new DOMException('The operation was aborted', 'AbortError');
        }
        return jsonResponse(emptyProviderPayload(p));
      });
      vi.stubGlobal('fetch', fetchTimeout);

      const timeoutRes = await refreshLiveData(malformedRes.intel, sampleCountries);
      expect(timeoutRes.intel.events.filter((e) => e.provider === provider)).toHaveLength(1);
      expect(timeoutRes.sources.find((s) => s.id === provider)?.detail).toContain('zaman aşımı');

      // 5. Invalid coordinates / invalid dates -> dropped safely, never synthesized as "now"
      const fetchBoundary = vi.fn(async (input: RequestInfo | URL) => {
        const p = matchProviderFromUrl(String(input));
        return jsonResponse(p === provider ? invalidBoundaryPayload(p) : emptyProviderPayload(p));
      });
      vi.stubGlobal('fetch', fetchBoundary);

      const boundaryRes = await refreshLiveData(emptyPayload(), sampleCountries);
      expect(boundaryRes.intel.events.filter((e) => e.provider === provider)).toHaveLength(0);

      // 6. Valid empty response after TTL -> clears old records cleanly
      vi.advanceTimersByTime(ttlMs + 5_000);
      const fetchEmpty = vi.fn(async (input: RequestInfo | URL) => {
        const p = matchProviderFromUrl(String(input));
        return jsonResponse(emptyProviderPayload(p));
      });
      vi.stubGlobal('fetch', fetchEmpty);

      const clearedRes = await refreshLiveData(okRes.intel, sampleCountries);
      expect(clearedRes.intel.events.filter((e) => e.provider === provider)).toHaveLength(0);
      expect(clearedRes.sources.find((s) => s.id === provider)?.status).toBe('online');
    });
  });
});
