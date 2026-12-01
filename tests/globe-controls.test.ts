import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  getClusterFocusAltitude,
  getGlobePixelRatio,
  scaleGlobePointOfView,
} from '../src/services/globeControls';
import { createGlobeMarkerElement } from '../src/services/globeMarkerHtml';
import { TopBar } from '../src/components/TopBar';

describe('globe controls', () => {
  it('zoom steps preserve the current globe target and stay within camera limits', () => {
    const current = { lat: 41, lng: 29, altitude: 2 };
    const zoomIn = scaleGlobePointOfView(current, 0.78);
    const zoomOut = scaleGlobePointOfView(current, 1.28);

    expect(zoomIn.lat).toBe(current.lat);
    expect(zoomIn.lng).toBe(current.lng);
    expect(zoomIn.altitude).toBeLessThan(current.altitude);
    expect(zoomOut.altitude).toBeGreaterThan(current.altitude);
    expect(scaleGlobePointOfView(current, 0.001).altitude).toBe(0.12);
    expect(scaleGlobePointOfView(current, 100).altitude).toBe(3.6);
    expect(scaleGlobePointOfView(current, Number.NaN)).toEqual(current);
  });

  it('cluster drill-down moves from regional clusters to individual records', () => {
    expect(getClusterFocusAltitude(2)).toBe(1.25);
    expect(getClusterFocusAltitude(1)).toBe(0.72);

    const onZoomCluster = vi.fn();
    const el = createGlobeMarkerElement(
      {
        type: 'cluster',
        id: 'cluster-1',
        lat: 39,
        lng: 35,
        detailLevel: 2,
        category: 'afet',
        severity: 'yuksek',
        categoryCounts: { afet: 3 },
        count: 3,
        sourceCount: 1,
      },
      {
        isRegionSelected: () => false,
        isEventSelected: () => false,
        onSelectRegion: vi.fn(),
        onSelectChokepoint: vi.fn(),
        onSelectEvent: vi.fn(),
        onZoomCluster,
      }
    );

    expect(el.getAttribute('aria-label')).toContain('bölgesel kümeleri aç');
    el.click();
    expect(onZoomCluster).toHaveBeenCalledWith(39, 35, 1.25);
  });

  it('globe sharpens high-capacity desktop rendering while protecting constrained systems', () => {
    expect(
      getGlobePixelRatio({
        devicePixelRatio: 2.5,
        isCoarsePointer: false,
        saveData: false,
        deviceMemory: 16,
        hardwareConcurrency: 16,
      })
    ).toBe(2);
    expect(
      getGlobePixelRatio({
        devicePixelRatio: 2,
        isCoarsePointer: false,
        saveData: false,
        deviceMemory: 4,
        hardwareConcurrency: 8,
      })
    ).toBe(1);
    expect(
      getGlobePixelRatio({
        devicePixelRatio: 1,
        isCoarsePointer: false,
        saveData: false,
      })
    ).toBe(1);
  });

  it('globe zoom and reset controls are connected to accessible toolbar buttons', () => {
    const onZoomInGlobe = vi.fn();
    const onZoomOutGlobe = vi.fn();
    const onResetView = vi.fn();

    render(
      React.createElement(TopBar, {
        totalActiveEvents: 0,
        lastUpdated: null,
        timeRange: '24h',
        viewMode: 'satellite',
        autoRotate: true,
        isRefreshing: false,
        sourceHealth: [],
        sourcePanelOpen: false,
        onToggleSourcePanel: vi.fn(),
        searchQuery: '',
        searchResults: [],
        searchInputRef: React.createRef<HTMLInputElement>(),
        onSearchChange: vi.fn(),
        onSelectSearchResult: vi.fn(),
        onToggleViewMode: vi.fn(),
        onToggleAutoRotate: vi.fn(),
        onZoomInGlobe,
        onZoomOutGlobe,
        onResetView,
        onRefreshLive: vi.fn(),
      })
    );

    fireEvent.click(screen.getByRole('button', { name: 'Küreyi yakınlaştır' }));
    fireEvent.click(screen.getByRole('button', { name: 'Küreyi uzaklaştır' }));
    fireEvent.click(screen.getByRole('button', { name: 'Başlangıç görünümüne dön' }));

    expect(onZoomInGlobe).toHaveBeenCalledTimes(1);
    expect(onZoomOutGlobe).toHaveBeenCalledTimes(1);
    expect(onResetView).toHaveBeenCalledTimes(1);
  });
});
