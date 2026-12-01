import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  countGlobeDensityEvents,
  createGlobeDensityLayer,
  getGlobeDensityColor,
} from '../src/services/globeDensity';
import type { IntelEvent } from '../src/types/intel';

const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
const componentSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/GlobeCanvas.tsx'), 'utf8');
const panelSource =
  fs.readFileSync(path.resolve(process.cwd(), 'src/components/LeftFilterPanel.tsx'), 'utf8') +
  '\n' +
  fs.readFileSync(path.resolve(process.cwd(), 'src/components/filters/LayerTogglesSection.tsx'), 'utf8');
const declarationSource = fs.readFileSync(path.resolve(process.cwd(), 'src/types/globe.gl.d.ts'), 'utf8');

function event(id: string, lat: number | null, lng: number | null, overrides: Partial<IntelEvent> = {}): IntelEvent {
  return {
    id,
    titleTr: id,
    originalTitle: id,
    summaryTr: id,
    category: 'afet',
    severity: 'orta',
    provider: 'USGS',
    lat,
    lng,
    countryIso3: null,
    countryNameTr: 'Test',
    locationNameTr: 'Test',
    publishedAt: '2026-11-23T10:00:00Z',
    sourceDomain: 'usgs.gov',
    sourceCountry: 'ABD',
    sourceCount: 1,
    sourceScore: 95,
    url: 'https://earthquake.usgs.gov/',
    locationPrecision: 'exact',
    ...overrides,
  };
}

describe('globe density', () => {
  it('event density uses valid coordinates only and follows zoom resolution', () => {
    const events = [
      event('one', 40, 30),
      event('two', 41, 31),
      event('three', 42, 32),
      event('approximate', 43, 33, { locationPrecision: 'approximate' }),
      event('unknown-location', 44, 34, { locationPrecision: 'unknown' }),
      event('title-mention', 45, 35, { locationPrecision: 'title-mention' }),
      event('none', null, null),
      event('invalid', 91, 0),
    ];
    const globalLayer = createGlobeDensityLayer(events, 2)[0];
    const localLayer = createGlobeDensityLayer(events, 0)[0];

    expect(globalLayer.points).toHaveLength(4);
    expect(countGlobeDensityEvents(events)).toBe(globalLayer.points.length);
    expect(globalLayer.points.every(({ weight }) => weight === 1)).toBe(true);
    expect(globalLayer.bandwidth).toBe(5);
    expect(localLayer.bandwidth).toBe(1.25);
    expect(globalLayer.topAltitude).toBeGreaterThan(localLayer.topAltitude);
    expect(createGlobeDensityLayer([event('none', null, null)], 2)).toEqual([]);
    expect(createGlobeDensityLayer([event('one', 40, 30), event('two', 41, 31)], 2)).toEqual([]);
  });

  it('density color transitions from low to high event concentration', () => {
    expect(getGlobeDensityColor(0)).toBe('rgb(45, 212, 191)');
    expect(getGlobeDensityColor(0.52)).toBe('rgb(250, 204, 21)');
    expect(getGlobeDensityColor(1)).toBe('rgb(239, 68, 68)');
    expect(getGlobeDensityColor(Number.NaN)).toBe(getGlobeDensityColor(0));
  });

  it('desktop layer toggle connects filtered events to Globe.gl heatmaps', () => {
    expect(appSource).toMatch(/showEventDensity: false/);
    expect(appSource).toMatch(/showEventDensity=\{filters\.showEventDensity\}/);
    expect(appSource).toMatch(/densityEventCount = useMemo/);
    expect(appSource).toMatch(/countGlobeDensityEvents\(filteredEvents\)/);
    expect(appSource).toMatch(/densityEventCount=\{densityEventCount\}/);
    expect(appSource).toMatch(/onToggleEventDensity=\{\(\) =>/);
    expect(panelSource).toMatch(/Olay Yoğunluğu/);
    expect(panelSource).toMatch(/aria-pressed=\{filters\.showEventDensity\}/);
    expect(panelSource).toMatch(/densityEventCount >= 3/);
    expect(panelSource).toMatch(/Bu filtrelerde koordinatlı kayıt yok/);
    expect(panelSource).toMatch(/Yoğunluk yüzeyi için en az 3 koordinatlı kayıt gerekir/);
    expect(panelSource).toMatch(/Olay yoğunluğu renk ölçeği: azdan yoğuna/);
    expect(panelSource).toMatch(/gradient\(90deg, #2dd4bf 0%, #facc15 52%, #ef4444 100%\)/);
    expect(componentSource).toMatch(/createGlobeDensityLayer\(events, detailLevel\)/);
    expect(componentSource).toMatch(/\.heatmapsData\(densityLayers\)/);
    expect(componentSource).toMatch(/\[events, detailLevel, showEventDensity\]/);
    expect(componentSource).toMatch(/\[densityLayers, isLowMotion\]/);
    expect(declarationSource).toMatch(/heatmapsData\(data: object\[\]\)/);
    expect(panelSource).toMatch(/Bilinmeyen konumlar dışarıda kalır/);
  });
});
