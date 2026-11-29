import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { selectGlobeRingEvents } from '../src/services/globeRings';
import type { IntelEvent } from '../src/types/intel';

const componentSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/GlobeCanvas.tsx'), 'utf8');

function event(id: string, lat: number | null, lng: number | null, overrides: Partial<IntelEvent> = {}): IntelEvent {
  return {
    id,
    titleTr: id,
    originalTitle: id,
    summaryTr: id,
    category: 'afet',
    severity: 'yuksek',
    provider: 'USGS',
    lat,
    lng,
    countryIso3: null,
    countryNameTr: 'Test',
    locationNameTr: 'Test',
    publishedAt: '2026-11-23T12:00:00Z',
    sourceDomain: 'usgs.gov',
    sourceCountry: 'ABD',
    sourceCount: 1,
    sourceScore: 95,
    url: 'https://earthquake.usgs.gov/',
    ...overrides,
  };
}

describe('globe rings', () => {
  it('selected event and nearest urgent events take priority for globe rings', () => {
    const selected = event('selected', 0, 0, { severity: 'dusuk' });
    const rings = selectGlobeRingEvents(
      [
        event('far-critical', 75, 70, { severity: 'kritik' }),
        event('near-high', 1, 1),
        event('near-critical', 2, 2, { severity: 'kritik' }),
        event('no-location', null, null, { severity: 'kritik' }),
      ],
      selected,
      { lat: 0, lng: 0 },
      3
    );

    expect(rings.map(({ id }) => id)).toEqual(['selected', 'near-high', 'near-critical']);
  });

  it('ring selection follows the viewport and respects caps and reduced motion', () => {
    const events = [
      event('near-view', 39, 35, { severity: 'kritik' }),
      event('far-view', -39, -145, { severity: 'kritik' }),
      event('second-near', 40, 36),
    ];

    expect(selectGlobeRingEvents(events, null, { lat: 39, lng: 35 }, 2).map(({ id }) => id)).toEqual([
      'near-view',
      'second-near',
    ]);
    expect(selectGlobeRingEvents(events, null, { lat: 39, lng: 35 }, 8, true)).toEqual([]);
    expect(selectGlobeRingEvents(events, null, { lat: 39, lng: 35 }, 0)).toEqual([]);
  });

  it('globe refreshes ring selection when detail zoom changes', () => {
    expect(componentSource).toMatch(/selectGlobeRingEvents\(/);
    expect(componentSource).toMatch(/\[events, overlayItems, selectedEvent, isLowMotion, detailLevel\]/);
  });
});
