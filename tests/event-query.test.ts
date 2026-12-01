import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { filterEvents, searchAll } from '../src/services/eventQuery';
import type { CountryIntel, FilterState, IntelEvent } from '../src/types/intel';

const BASE_TIME = new Date('2026-11-26T12:00:00.000Z');

const defaultFilters: FilterState = {
  categories: {
    catisma: true,
    diplomasi: true,
    ekonomi: true,
    afet: true,
    teknoloji: true,
    gundem: true,
  },
  sources: {
    USGS: true,
    GDELT: true,
    EMSC: true,
    EONET: true,
    NWS: true,
    GDACS: true,
    SWPC: true,
    WIKIMEDIA: true,
  },
  minSeverity: 'tumu',
  sourceScoreFilter: 'tumu',
  timelineHours: 24,
  searchQuery: '',
  showProvinces: true,
  showChokepoints: true,
  showEventDensity: false,
  timeRange: '24h',
};

function makeEvent(overrides: Partial<IntelEvent> & { id: string }): IntelEvent {
  return {
    titleTr: 'Varsayılan Başlık',
    originalTitle: 'Default Title',
    summaryTr: 'Özet',
    category: 'afet',
    severity: 'orta',
    lat: 39,
    lng: 35,
    countryIso3: 'TUR',
    countryNameTr: 'Türkiye',
    locationNameTr: 'Ankara',
    publishedAt: new Date(BASE_TIME.getTime() - 2 * 3600 * 1000).toISOString(),
    sourceDomain: 'usgs.gov',
    sourceCountry: 'ABD',
    sourceCount: 1,
    sourceScore: 95,
    url: 'https://earthquake.usgs.gov/',
    provider: 'USGS',
    ...overrides,
  };
}

describe('eventQuery (filterEvents & searchAll)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(BASE_TIME);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('filters events by category, provider, severity, source score, timeline window, and search text', () => {
    const events: IntelEvent[] = [
      makeEvent({ id: 'match', titleTr: 'Ege Depremi', severity: 'kritik', sourceScore: 98 }),
      makeEvent({ id: 'old', publishedAt: new Date(BASE_TIME.getTime() - 48 * 3600 * 1000).toISOString() }),
      makeEvent({ id: 'low-score', sourceScore: 75 }),
      makeEvent({ id: 'hidden-provider', provider: 'GDELT' }),
      makeEvent({ id: 'hidden-category', category: 'ekonomi' }),
    ];

    const filtered = filterEvents(events, {
      ...defaultFilters,
      categories: { ...defaultFilters.categories, ekonomi: false },
      sources: { ...defaultFilters.sources, GDELT: false },
      minSeverity: 'kritik',
      sourceScoreFilter: '93plus',
      searchQuery: 'ege',
    });

    expect(filtered.map((e) => e.id)).toEqual(['match']);
  });

  it('searchAll returns matching countries, chokepoints, and events while ignoring short queries', () => {
    const countries: CountryIntel[] = [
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
    const events = [makeEvent({ id: 'ev-ankara', titleTr: 'Ankara yakınında sismik hareket' })];

    expect(searchAll('a', countries, events)).toEqual([]);

    const results = searchAll('Ankara', countries, events);
    expect(results.some((r) => r.type === 'country' && r.countryIso3 === 'TUR')).toBe(true);
    expect(results.some((r) => r.type === 'province')).toBe(true);
    expect(results.some((r) => r.type === 'event' && r.id === 'ev-ankara')).toBe(true);
  });
});
