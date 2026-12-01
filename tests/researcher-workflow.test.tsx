import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { IDBFactory } from 'fake-indexeddb';
import {
  EMPTY_WATCHLIST,
  loadWatchlist,
  saveWatchlist,
  toggleWatchlistCountry,
  toggleWatchlistEvent,
} from '../src/services/watchlistService';
import { eventsToCsvExport, eventsToJsonExport } from '../src/services/exportService';
import { computeCountryEventCounts, getCountryChoroplethColor } from '../src/services/globeCountryChoropleth';
import { GlobalFeedPanel } from '../src/components/GlobalFeedPanel';
import type { CountryIntel, IntelEvent } from '../src/types/intel';

const SAMPLE_EVENT: IntelEvent = {
  id: 'ev-1',
  titleTr: '=HYPERLINK("https://evil.test","Click")',
  originalTitle: 'Sample Event',
  summaryTr: 'Özet',
  category: 'afet',
  severity: 'yuksek',
  lat: 39.9,
  lng: 32.8,
  countryIso3: 'TUR',
  countryNameTr: 'Türkiye',
  locationNameTr: 'Ankara',
  publishedAt: '2026-12-01T10:00:00Z',
  sourceDomain: 'earthquake.usgs.gov',
  sourceCountry: 'Küresel',
  sourceCount: 1,
  sourceScore: 99,
  url: 'https://earthquake.usgs.gov/1',
  provider: 'USGS',
  locationPrecision: 'exact',
};

const SAMPLE_GDELT: IntelEvent = {
  ...SAMPLE_EVENT,
  id: 'gdelt-1',
  titleTr: 'Gündem — Turkey economy update',
  lat: null,
  lng: null,
  countryIso3: null,
  countryNameTr: 'Konum belirlenmedi',
  locationNameTr: 'Konum belirlenmedi',
  provider: 'GDELT',
  locationPrecision: 'title-mention',
};

describe('researcher workflow (watchlist, export, country choropleth)', () => {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', new IDBFactory());
  });

  it('persists watchlist countries and events in IndexedDB', async () => {
    let state = toggleWatchlistCountry(EMPTY_WATCHLIST, 'tur');
    state = toggleWatchlistEvent(state, SAMPLE_EVENT);
    await saveWatchlist(state);

    const loaded = await loadWatchlist();
    expect(loaded.countryIso3s).toEqual(['TUR']);
    expect(loaded.events.map((e) => e.id)).toEqual(['ev-1']);

    const removed = toggleWatchlistCountry(loaded, 'TUR');
    expect(removed.countryIso3s).toEqual([]);
  });

  it('exports CSV with UTF-8 BOM and neutralizes CSV formula injection', () => {
    const csv = eventsToCsvExport([SAMPLE_EVENT]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain("'=HYPERLINK");

    const json = JSON.parse(eventsToJsonExport([SAMPLE_EVENT])) as { count: number; events: Array<{ id: string }> };
    expect(json.count).toBe(1);
    expect(json.events[0].id).toBe('ev-1');
  });

  it('computeCountryEventCounts excludes unlocated GDELT events per P-03', () => {
    const counts = computeCountryEventCounts([SAMPLE_EVENT, SAMPLE_GDELT]);
    expect(counts.get('TUR')).toBe(1);
    expect(counts.size).toBe(1);
    expect(getCountryChoroplethColor(1, 1, false)).toContain('rgba(');
  });

  it('GlobalFeedPanel renders İzlenenler tab with watched countries and events', () => {
    const onSelectCountry = vi.fn();
    const onUnwatchCountry = vi.fn();
    const onUnwatchEvent = vi.fn();
    const country: CountryIntel = {
      iso2: 'TR',
      iso3: 'TUR',
      numericCode: '792',
      nameTr: 'Türkiye',
      nameEn: 'Turkey',
      officialNameTr: 'Türkiye Cumhuriyeti',
      capitalTr: 'Ankara',
      population: 85000000,
      areaKm2: 783562,
      regionTr: 'Asya',
      subregionTr: 'Batı Asya',
      governmentFormTr: 'Cumhuriyet',
      flagUrl: '',
      headOfState: null,
      headOfGovernment: null,
      wikidataId: 'Q43',
      lat: 39,
      lng: 35,
    };

    render(
      <GlobalFeedPanel
        open
        events={[SAMPLE_EVENT]}
        selectedEventId={null}
        watchedCountries={[country]}
        watchedEvents={[SAMPLE_EVENT]}
        onSelectEvent={vi.fn()}
        onSelectCountry={onSelectCountry}
        onUnwatchCountry={onUnwatchCountry}
        onUnwatchEvent={onUnwatchEvent}
        onResetFilters={vi.fn()}
        onClose={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: /İzlenenler/i }));
    expect(screen.getByText(/İzlenen Ülkeler \(1\)/)).toBeInTheDocument();

    fireEvent.click(screen.getByText('Türkiye'));
    expect(onSelectCountry).toHaveBeenCalledWith(country);

    fireEvent.click(screen.getByRole('button', { name: 'Türkiye ülkesini izlemeden çıkar' }));
    expect(onUnwatchCountry).toHaveBeenCalledWith('TUR');
  });
});
