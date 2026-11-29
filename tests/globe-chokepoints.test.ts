import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { STRATEGIC_CHOKEPOINTS } from '../src/data/chokepoints';
import { getChokepointMarkers } from '../src/services/globeOverlays';

const componentSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/GlobeCanvas.tsx'), 'utf8');
const panelSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/RightIntelPanel.tsx'), 'utf8');
const eventQuerySource = fs.readFileSync(path.resolve(process.cwd(), 'src/services/eventQuery.ts'), 'utf8');

describe('strategic chokepoints', () => {
  it('enabled chokepoint layer maps every strategic location to a globe marker', () => {
    const markers = getChokepointMarkers(STRATEGIC_CHOKEPOINTS, true);

    expect(markers).toHaveLength(8);
    expect(markers.map(({ data }) => data.id)).toEqual(STRATEGIC_CHOKEPOINTS.map(({ id }) => id));
    for (const marker of markers) {
      expect(marker.type).toBe('chokepoint');
      expect(marker.id).toBe(marker.data.id);
      expect(marker.lat).toBe(marker.data.lat);
      expect(marker.lng).toBe(marker.data.lng);
    }
    expect(getChokepointMarkers(STRATEGIC_CHOKEPOINTS, false)).toEqual([]);
    const selected = getChokepointMarkers(STRATEGIC_CHOKEPOINTS, true, 'choke-hormuz');
    expect(selected.find(({ id }) => id === 'choke-hormuz')?.isSelected).toBe(true);
    expect(selected.find(({ id }) => id === 'choke-suez')?.isSelected).toBe(false);
  });

  it('globe renders chokepoint markers with a selectable, explicitly static label', () => {
    expect(componentSource).toMatch(/getChokepointMarkers\(\s*STRATEGIC_CHOKEPOINTS,\s*showChokepoints,\s*selectedChokepoint\?\.id/);
    expect(componentSource).toMatch(/liveuamap-chokepoint-badge/);
    expect(componentSource).toMatch(/Yerel referans kaydı/);
    expect(componentSource).toMatch(/onSelectChokepointRef\.current\?\.\(chokepoint\)/);
    expect(componentSource).toMatch(/\.ringsData\(ringEvents\)/);
  });

  it('static chokepoint reference data does not present unsupported live risk or vessel counts', () => {
    for (const chokepoint of STRATEGIC_CHOKEPOINTS) {
      expect('threatLevel' in chokepoint).toBe(false);
      expect('dailyVessels' in chokepoint).toBe(false);
      expect('oilTransitShare' in chokepoint).toBe(false);
      expect('monitoringRadiusKm' in chokepoint).toBe(false);
    }

    expect(panelSource).toMatch(/güncel gemi trafiği veya tehdit değerlendirmesi içermez/i);
    expect(panelSource).not.toMatch(/selectedChokepoint\.(threatLevel|dailyVessels|oilTransitShare)/);
    expect(eventQuerySource).toMatch(/Stratejik Deniz Geçidi · \$\{ch\.region\}/);
    expect(eventQuerySource).not.toMatch(/\$\{ch\.threatLevel\}/);
  });
});
