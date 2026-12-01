import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { describeFetchError, fetchJsonWithTimeout } from '../src/services/httpClient';
import { SourceHealthPopover } from '../src/components/topbar/SourceHealthPopover';
import {
  classifyLiveHeadline,
  findMentionedCountry,
  getGdeltLocationEvidence,
  getPublisherSourceScore,
  mapEonetEventToIntelEvent,
  mapGdacsFeatureToIntelEvent,
  mapNwsAlertToIntelEvent,
  mergeEventsForRefreshedProviders,
  parseClientGdeltDate,
} from '../src/services/providerMappers';
import { updateRegionsWithLiveEvents } from '../src/services/eventQuery';
import { isSourceCacheFresh, normalizeSourceTimestamp } from '../src/services/sourceCachePolicy';
import type { IntelEvent, RegionInfo } from '../src/types/intel';

const dataServiceSource = fs.readFileSync(path.resolve(process.cwd(), 'src/services/dataService.ts'), 'utf8');

describe('headline classification, location evidence & provider mappers', () => {
  it('classifies live headlines across the supported event categories', () => {
    expect(classifyLiveHeadline('Wildfire spreads across the region')).toBe('afet');
    expect(classifyLiveHeadline('Ransomware attack hits public hospitals')).toBe('teknoloji');
    expect(classifyLiveHeadline('Missile strike reported near the border')).toBe('catisma');
    expect(classifyLiveHeadline('New sanctions target oil exports')).toBe('ekonomi');
    expect(classifyLiveHeadline('Election talks resume after summit')).toBe('diplomasi');
    expect(classifyLiveHeadline('Humanitarian aid reaches displaced families')).toBe('gundem');
  });

  it('only associates a country explicitly mentioned in the headline', () => {
    const countries = [{ nameEn: 'United States' }, { nameEn: 'Iran' }, { nameEn: 'Georgia' }];
    expect(findMentionedCountry('Officials meet in Iran', countries)?.nameEn).toBe('Iran');
    expect(findMentionedCountry('Publisher in United States reports events abroad', countries)?.nameEn).toBe(
      'United States'
    );
    expect(findMentionedCountry('Global markets react to new data', countries)).toBeNull();
    expect(findMentionedCountry('Iranian officials issue a statement', countries)).toBeNull();
  });

  it('GDELT headline country mentions never become incident locations', () => {
    const countries = [{ nameEn: 'Iran', nameTr: 'İran', iso3: 'IRN' }];
    const evidence = getGdeltLocationEvidence('Officials meet in Iran', countries);
    expect(evidence.countryIso3).toBeNull();
    expect(evidence.countryNameTr).toBe('Konum belirlenmedi');
    expect(evidence.locationPrecision).toBe('title-mention');
    expect(evidence.mentionNote).toMatch(/konumu doğrulanmış değildir/);
    expect(getGdeltLocationEvidence('Global markets react', countries).locationPrecision).toBe('unknown');
  });

  it('publisher source scores match trusted domains without suffix spoofing', () => {
    expect(getPublisherSourceScore('reuters.com')).toBe(94);
    expect(getPublisherSourceScore('www.reuters.com')).toBe(94);
    expect(getPublisherSourceScore('imitationreuters.com')).toBe(75);
    expect(getPublisherSourceScore('un.org')).toBe(90);
  });

  it('seeded GDELT articles never inherit publisher coordinates as event locations', () => {
    const payload = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'public/data/world-intel.json'), 'utf8')
    ) as { events: Array<IntelEvent & { trustScore?: number }> };
    const articles = payload.events.filter((event) => event.provider === 'GDELT');
    expect(articles.length).toBeGreaterThan(0);
    expect(articles.every((event) => event.lat === null && event.lng === null)).toBe(true);
    expect(articles.every((event) => event.countryIso3 === null)).toBe(true);
    expect(articles.every((event) => event.locationPrecision === 'unknown' || event.locationPrecision === 'title-mention')).toBe(true);
    expect(articles.every((event) => event.sourceCount === 1)).toBe(true);
    expect(articles.every((event) => Number.isFinite(event.sourceScore) && !('trustScore' in event))).toBe(true);
  });

  it('emergency fallback contains no fabricated current events', () => {
    expect(dataServiceSource).toMatch(/const EMERGENCY_PAYLOAD:[\s\S]*?events:\s*\[\]/);
    const fallback = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'public/data/fallback-intel.json'), 'utf8')
    ) as { events: unknown[] };
    expect(fallback.events).toEqual([]);
  });

  it('live source refresh preserves failure reasons instead of reporting silent nulls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 503,
      headers: new Headers(),
    } as Response);
    await expect(fetchJsonWithTimeout('https://example.test/fail', 500)).rejects.toThrow('Kaynak HTTP 503');
    fetchSpy.mockRestore();

    expect(describeFetchError(new DOMException('Aborted', 'AbortError'))).toBe('İstek zaman aşımına uğradı');
    expect(describeFetchError(new TypeError('Failed to fetch'))).toContain('CORS dahil');

    render(
      React.createElement(SourceHealthPopover, {
        sourceHealth: [
          {
            id: 'USGS',
            label: 'USGS Depremler',
            status: 'stale',
            updatedAt: null,
            eventCount: 0,
            detail: 'Ağ hatası',
          },
        ],
        sourcePanelOpen: true,
        loadedFromCache: false,
        hasLiveProvider: false,
        isRefreshing: false,
        lastUpdated: null,
        onToggleSourcePanel: vi.fn(),
        onRefreshLive: vi.fn(),
      })
    );
    expect(screen.getByText(/henüz başarılı kontrol yok/i)).toBeInTheDocument();
    expect(screen.getByText(/Sağlayıcı hatası: Ağ hatası/)).toBeInTheDocument();
  });

  it('regional live counts require provider coordinates and 280 km proximity', () => {
    const region: RegionInfo = {
      id: 'test-region',
      countryIso3: 'TUR',
      lat: 39,
      lng: 35,
      name: 'Anadolu',
      centerCity: 'Ankara',
    };
    const baseEvent: Omit<IntelEvent, 'id'> = {
      titleTr: 'Rapor',
      originalTitle: 'Report',
      summaryTr: 'Özet',
      category: 'gundem',
      severity: 'dusuk',
      lat: 39,
      lng: 35,
      countryIso3: 'TUR',
      countryNameTr: 'Türkiye',
      locationNameTr: 'Ankara',
      publishedAt: '2026-11-22T12:00:00Z',
      sourceDomain: 'example.org',
      sourceCountry: 'Türkiye',
      sourceCount: 1,
      sourceScore: 90,
      url: 'https://example.org',
      provider: 'USGS',
    };
    const result = updateRegionsWithLiveEvents([region], [
      { ...baseEvent, id: 'near', titleTr: 'Yakın olay' },
      { ...baseEvent, id: 'far', lat: 0, lng: 0, titleTr: 'Uzak olay' },
      { ...baseEvent, id: 'no-coordinate', lat: null, lng: null, titleTr: 'Koordinatsız haber', summaryTr: 'Anadolu yakınında' },
    ]);

    expect(result[0].activeEventsCount).toBe(1);
    expect(result[0].latestEventTitle).toBe('Yakın olay');
    expect((result[0] as unknown as Record<string, unknown>).status).toBeUndefined();
    expect((result[0] as unknown as Record<string, unknown>).threatScore).toBeUndefined();
  });

  it('NWS alerts retain warning semantics and use an approximate polygon center', () => {
    const event = mapNwsAlertToIntelEvent({
      id: 'https://api.weather.gov/alerts/urn:nws:alert:abc',
      properties: {
        id: 'urn:nws:alert:abc',
        event: 'Flood Warning',
        headline: 'Flood Warning issued for Test County',
        areaDesc: 'Test County',
        severity: 'Severe',
        sent: '2026-11-22T12:00:00Z',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [[[-101, 30], [-99, 30], [-99, 32], [-101, 32], [-101, 30]]],
      },
    });

    expect(event).not.toBeNull();
    expect(event!.provider).toBe('NWS');
    expect(event!.category).toBe('afet');
    expect(event!.severity).toBe('yuksek');
    expect(event!.lat).toBe(31);
    expect(event!.lng).toBe(-100);
    expect(event!.countryIso3).toBeNull();
    expect(event!.locationPrecision).toBe('approximate');
    expect(event!.summaryTr).toMatch(/doğrulanmış olay yeri değildir/);
    expect(event!.url).toMatch(/api\.weather\.gov\/alerts/);
  });

  it('NWS alerts without geometry remain in lists and create no map pin', () => {
    const event = mapNwsAlertToIntelEvent({
      id: 'nws-no-geometry',
      properties: {
        event: 'Small Craft Advisory',
        areaDesc: 'Coastal Waters',
        severity: 'Moderate',
        sent: '2026-11-22T12:00:00Z',
      },
      geometry: null,
    });

    expect(event).not.toBeNull();
    expect(event!.lat).toBeNull();
    expect(event!.lng).toBeNull();
    expect(event!.locationPrecision).toBe('unknown');
    expect(event!.publishedAt).toBe('2026-11-22T12:00:00.000Z');
    expect(event!.summaryTr).toMatch(/koordinat sağlamadı/);
    expect(mapNwsAlertToIntelEvent({ id: 'missing-time', properties: { event: 'Missing timestamp' } })).toBeNull();
    expect(mapNwsAlertToIntelEvent({ properties: { event: 'Missing ID' } })).toBeNull();
  });

  it('successful empty provider refresh clears only that provider and preserves stale sources', () => {
    const current = [
      { id: 'old-alert', provider: 'NWS', publishedAt: '2026-11-22T12:00:00Z' },
      { id: 'last-known-quake', provider: 'USGS', publishedAt: '2026-11-22T11:00:00Z' },
      { id: 'system', provider: 'SİSTEM', publishedAt: '2026-11-22T10:00:00Z' },
    ] as IntelEvent[];

    const result = mergeEventsForRefreshedProviders(current, [], new Set(['NWS']));
    expect(result.map((event) => event.id)).toEqual(['last-known-quake', 'system']);
  });

  it('source TTL treats invalid and future timestamps as stale', () => {
    const now = Date.parse('2026-11-22T12:00:00Z');

    expect(isSourceCacheFresh('2026-11-22T11:59:30Z', now, 60_000)).toBe(true);
    expect(isSourceCacheFresh('2026-11-22T11:59:00Z', now, 60_000)).toBe(false);
    expect(isSourceCacheFresh('2026-11-22T11:58:00Z', now, 60_000)).toBe(false);
    expect(isSourceCacheFresh('not-a-date', now, 60_000)).toBe(false);
    expect(isSourceCacheFresh('2026-11-23T12:00:00Z', now, 60_000)).toBe(false);
    expect(isSourceCacheFresh(undefined, now, 60_000)).toBe(false);
    expect(isSourceCacheFresh('2026-11-22T11:59:30Z', now, 0)).toBe(false);
  });

  it('provider timestamps are normalized only when the source supplied a valid time', () => {
    expect(normalizeSourceTimestamp('2026-11-22T12:00:00Z')).toBe('2026-11-22T12:00:00.000Z');
    expect(normalizeSourceTimestamp('not-a-date')).toBeNull();
    expect(normalizeSourceTimestamp(undefined)).toBeNull();
  });

  it('GDELT dates do not assign the current time to undated headlines', () => {
    expect(parseClientGdeltDate('20261122T120000Z')).toBe('2026-11-22T12:00:00.000Z');
    expect(parseClientGdeltDate(undefined)).toBeNull();
    expect(parseClientGdeltDate('invalid')).toBeNull();
  });

  it('EONET events require a source timestamp and valid point before they enter the live feed', () => {
    const event = mapEonetEventToIntelEvent({
      id: 'EONET_123',
      title: 'Example wildfire',
      categories: [{ title: 'Wildfires' }],
      geometry: [{ type: 'Point', coordinates: [-120, 38], date: '2026-11-22T12:00:00Z' }],
    });
    expect(event).not.toBeNull();
    expect(event!.provider).toBe('EONET');
    expect(event!.publishedAt).toBe('2026-11-22T12:00:00.000Z');
    expect(event!.locationPrecision).toBe('exact');
    expect(
      mapEonetEventToIntelEvent({
        id: 'EONET_124',
        title: 'Undated event',
        geometry: [{ type: 'Point', coordinates: [1, 2] }],
      })
    ).toBeNull();
    expect(
      mapEonetEventToIntelEvent({
        id: 'EONET_125',
        title: 'Invalid point',
        geometry: [{ type: 'Point', coordinates: [190, 95], date: '2026-11-22T12:00:00Z' }],
      })
    ).toBeNull();
  });

  it('GDACS features expose source alarm details and keep approximate points out of country attribution', () => {
    const event = mapGdacsFeatureToIntelEvent({
      geometry: { type: 'Point', coordinates: [14.216, 47.431] },
      properties: {
        eventtype: 'FL',
        eventid: 12345,
        episodeid: 3,
        name: 'Flood in Example Basin',
        country: 'Country A, Country B',
        alertlevel: 'Orange',
        iscurrent: 'true',
        todate: '2026-11-22T18:03:24',
        url: { report: 'https://www.gdacs.org/report.aspx?eventid=12345' },
        severitydata: { severitytext: 'Affected area 120 km2' },
      },
    });

    expect(event).not.toBeNull();
    expect(event!.provider).toBe('GDACS');
    expect(event!.category).toBe('afet');
    expect(event!.severity).toBe('yuksek');
    expect(event!.lat).toBe(47.431);
    expect(event!.lng).toBe(14.216);
    expect(event!.countryIso3).toBeNull();
    expect(event!.locationPrecision).toBe('approximate');
    expect(event!.publishedAt).toBe('2026-11-22T18:03:24.000Z');
    expect(event!.summaryTr).toMatch(/bağımsız doğrulaması değildir/);
    expect(event!.summaryTr).toMatch(/Affected area 120 km2/);
    expect(event!.url).toMatch(/report\.aspx/);
  });

  it('GDACS mapper rejects missing identity and non-point geometry rather than inventing a pin', () => {
    const validProperties = { eventtype: 'WF', eventid: 10, name: 'Fire in Example' };
    expect(
      mapGdacsFeatureToIntelEvent({
        geometry: { type: 'Polygon', coordinates: [[[1, 2], [3, 4], [1, 2]]] },
        properties: validProperties,
      })
    ).toBeNull();
    expect(
      mapGdacsFeatureToIntelEvent({
        geometry: { type: 'Point', coordinates: [181, 95] },
        properties: validProperties,
      })
    ).toBeNull();
    expect(
      mapGdacsFeatureToIntelEvent({
        geometry: { type: 'Point', coordinates: [1, 2] },
        properties: validProperties,
      })
    ).toBeNull();
    expect(
      mapGdacsFeatureToIntelEvent({
        geometry: { type: 'Point', coordinates: [1, 2] },
        properties: { eventtype: 'WF', name: 'Missing id' },
      })
    ).toBeNull();
  });
});
