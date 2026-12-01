import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { STRATEGIC_CHOKEPOINTS } from '../src/data/chokepoints';
import { getChokepointMarkers } from '../src/services/globeOverlays';
import { createGlobeMarkerElement } from '../src/services/globeMarkerHtml';
import { ChokepointDetailView } from '../src/components/intel/GeoEntityDetailView';
import { searchAll } from '../src/services/eventQuery';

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
    const [marker] = getChokepointMarkers(STRATEGIC_CHOKEPOINTS, true, 'choke-istanbul');
    const onSelectChokepoint = vi.fn();
    const el = createGlobeMarkerElement(marker, {
      isRegionSelected: () => false,
      isEventSelected: () => false,
      onSelectRegion: vi.fn(),
      onSelectChokepoint,
      onSelectEvent: vi.fn(),
      onZoomCluster: vi.fn(),
    });

    expect(el.className).toContain('liveuamap-chokepoint-badge');
    expect(el.getAttribute('aria-label')).toContain('Yerel referans kaydı');
    el.click();
    expect(onSelectChokepoint).toHaveBeenCalledWith(marker.data);
  });

  it('static chokepoint reference data does not present unsupported live risk or vessel counts', () => {
    for (const chokepoint of STRATEGIC_CHOKEPOINTS) {
      expect('threatLevel' in chokepoint).toBe(false);
      expect('dailyVessels' in chokepoint).toBe(false);
      expect('oilTransitShare' in chokepoint).toBe(false);
      expect('monitoringRadiusKm' in chokepoint).toBe(false);
    }

    render(React.createElement(ChokepointDetailView, { chokepoint: STRATEGIC_CHOKEPOINTS[0] }));
    expect(screen.getByText(/güncel gemi trafiği veya tehdit değerlendirmesi içermez/i)).toBeInTheDocument();

    const results = searchAll('Hürmüz', [], []);
    expect(results.some((r) => r.type === 'chokepoint' && r.subtitle.includes('Stratejik Deniz Geçidi'))).toBe(true);
  });
});
