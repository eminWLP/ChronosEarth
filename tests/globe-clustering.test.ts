import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { groupEventsForGlobe } from '../src/services/globeClusters';
import type { IntelEvent } from '../src/types/intel';

const globeStyles = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

function event(id: string, lat: number | null, lng: number | null, overrides: Partial<IntelEvent> = {}): IntelEvent {
  return {
    id,
    titleTr: id,
    originalTitle: id,
    summaryTr: id,
    category: 'afet',
    severity: 'dusuk',
    provider: 'GDACS',
    lat,
    lng,
    countryIso3: null,
    countryNameTr: 'Test',
    locationNameTr: 'Test',
    publishedAt: '2026-11-22T12:00:00Z',
    sourceDomain: 'gdacs.org',
    sourceCountry: 'Küresel',
    sourceCount: 1,
    sourceScore: 90,
    url: 'https://www.gdacs.org/',
    ...overrides,
  };
}

describe('globe clustering', () => {
  it('global view clusters nearby events but retains their count and strongest severity', () => {
    const grouped = groupEventsForGlobe(
      [
        event('a', 8, 25),
        event('b', 9, 26, { severity: 'kritik', provider: 'USGS' }),
        event('c', 8.5, 24, { severity: 'orta' }),
      ],
      2,
      null
    );

    expect(grouped).toHaveLength(1);
    const first = grouped[0];
    expect(first.type).toBe('cluster');
    if (first.type === 'cluster') {
      expect(first.count).toBe(3);
      expect(first.sourceCount).toBe(2);
      expect(first.severity).toBe('kritik');
      expect(first.lat).toBeGreaterThanOrEqual(8);
      expect(first.lat).toBeLessThanOrEqual(9);
    }
  });

  it('nearby event types share one cluster while distant events stay separate', () => {
    const grouped = groupEventsForGlobe(
      [
        event('fire-a', 8, 25),
        event('fire-b', 8.5, 25.5),
        event('conflict', 8.2, 25.2, { category: 'catisma' }),
        event('far', -40, 120),
        event('no-location', null, null),
      ],
      1,
      null
    );

    expect(grouped).toHaveLength(2);
    const clusters = grouped.filter((item) => item.type === 'cluster');
    expect(clusters).toHaveLength(1);
    if (clusters[0].type === 'cluster') {
      expect(clusters[0].count).toBe(3);
    }
    expect(grouped.every((item) => item.id !== 'ev-no-location')).toBe(true);
  });

  it('mixed clusters retain per-category counts and dominant category', () => {
    const grouped = groupEventsForGlobe(
      [
        event('disaster', 8, 25),
        event('conflict-a', 8.1, 25.1, { category: 'catisma' }),
        event('conflict-b', 8.2, 25.2, { category: 'catisma' }),
      ],
      2,
      null
    );

    expect(grouped).toHaveLength(1);
    const first = grouped[0];
    expect(first.type).toBe('cluster');
    if (first.type === 'cluster') {
      expect(first.category).toBe('catisma');
      expect(first.categoryCounts).toEqual({ afet: 1, catisma: 2 });
    }
  });

  it('mixed cluster markers render a proportional category color strip and readable labels', () => {
    const markerHtmlSource = fs.readFileSync(path.resolve(process.cwd(), 'src/services/globeMarkerHtml.ts'), 'utf8');
    expect(markerHtmlSource).toMatch(/liveuamap-cluster__categories/);
    expect(markerHtmlSource).toMatch(/marker\.style\.flexGrow = String\(count\)/);
    expect(markerHtmlSource).toMatch(/marker\.style\.backgroundColor = CATEGORY_META\[category as EventCategory\]\.color/);
    expect(globeStyles).toMatch(/\.liveuamap-cluster__categories > i/);
  });

  it('local view and selected events remain individually actionable', () => {
    const grouped = groupEventsForGlobe(
      [event('selected', 8, 25), event('nearby', 8.5, 25.5)],
      2,
      'selected'
    );

    expect(grouped).toHaveLength(2);
    expect(grouped.find((item) => item.type === 'event')?.data.id).toBe('selected');
    expect(
      groupEventsForGlobe([event('one', 8, 25), event('two', 8.5, 25.5)], 0, null).every(
        (item) => item.type === 'event'
      )
    ).toBe(true);
  });

  it('clusters crossing the antimeridian keep their center near 180 degrees longitude', () => {
    const grouped = groupEventsForGlobe([event('west', 10, 179.5), event('east', 10, -179.5)], 2, null);

    expect(grouped).toHaveLength(1);
    const first = grouped[0];
    expect(first.type).toBe('cluster');
    if (first.type === 'cluster') {
      expect(first.count).toBe(2);
      expect(Math.abs(first.lat - 10)).toBeLessThan(0.1);
      expect(Math.abs(Math.abs(first.lng) - 180)).toBeLessThan(1);
    }
  });

  it('spatially indexed global clustering also handles the antimeridian', () => {
    const fillers = Array.from({ length: 1_501 }, (_, index) =>
      event(`filler-${index}`, -70 + (index % 140), ((index * 131) % 360) - 180)
    );
    const grouped = groupEventsForGlobe(
      [...fillers, event('west', 10, 179.5), event('east', 10, -179.5)],
      2,
      null
    );
    const datelineCluster = grouped.find(
      (item) =>
        item.type === 'cluster' &&
        item.count >= 2 &&
        item.lat > 8 &&
        item.lat < 11 &&
        Math.abs(item.lng) > 170
    );

    expect(datelineCluster).toBeDefined();
    if (datelineCluster) {
      expect(Math.abs(Math.abs(datelineCluster.lng) - 180)).toBeLessThan(1);
    }
  });
});
