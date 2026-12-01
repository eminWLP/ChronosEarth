import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PanelErrorBoundary } from '../src/components/PanelErrorBoundary';
import { createGeoResourceStore, loadCachedGeoResource } from '../src/services/geoResourceLoader';
import { extractGeometryCenter } from '../src/services/geoWinding';
import { idbSet } from '../src/services/idbCache';
import { loadPreferences, savePreferences } from '../src/services/preferencesService';
import type { FilterState } from '../src/types/intel';

const BASE_FILTERS: FilterState = {
  categories: {
    catisma: true,
    diplomasi: true,
    ekonomi: true,
    afet: true,
    teknoloji: true,
    gundem: true,
  },
  sources: {
    GDELT: true,
    USGS: true,
    EMSC: true,
    EONET: true,
    NWS: true,
    GDACS: true,
    SWPC: true,
    WIKIMEDIA: true,
  },
  minSeverity: 'tumu',
  sourceScoreFilter: 'tumu',
  timeRange: '24h',
  timelineHours: 24,
  searchQuery: '',
  showProvinces: true,
  showDistricts: false,
  showDisputedAreas: false,
  showChokepoints: true,
  showEventDensity: false,
  showCountryChoropleth: false,
};

describe('resilience & preventive guardrails', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists showDistricts and showDisputedAreas across loadPreferences', () => {
    savePreferences({
      viewMode: 'tactical',
      autoRotate: false,
      filters: { ...BASE_FILTERS, showDistricts: true, showDisputedAreas: true },
    });

    const loaded = loadPreferences(BASE_FILTERS);
    expect(loaded.filters.showDistricts).toBe(true);
    expect(loaded.filters.showDisputedAreas).toBe(true);
  });

  it('computes antimeridian-safe center on unit circle without snapping to 0° longitude', () => {
    const pacificCenter = extractGeometryCenter({
      type: 'Polygon',
      coordinates: [
        [
          [179, -18],
          [-179, -18],
          [-179, -16],
          [179, -16],
          [179, -18],
        ],
      ],
    });

    expect(pacificCenter).not.toBeNull();
    expect(pacificCenter!.lat).toBeCloseTo(-17, 1);
    expect(Math.abs(pacificCenter!.lng)).toBeGreaterThan(170);
  });

  it('deduplicates concurrent geo resource loads and falls back to stale IndexedDB cache on network failure', async () => {
    const store = createGeoResourceStore<{ id: string }>();
    const fetchSpy = vi.fn(async () => [{ id: 'fresh-1' }]);

    const [a, b] = await Promise.all([
      loadCachedGeoResource({
        store,
        cacheKey: 'k1',
        idbKey: 'test-geo-k1',
        ttlMs: 60_000,
        validateItem: (x) => Boolean(x.id),
        fetchItems: fetchSpy,
      }),
      loadCachedGeoResource({
        store,
        cacheKey: 'k1',
        idbKey: 'test-geo-k1',
        ttlMs: 60_000,
        validateItem: (x) => Boolean(x.id),
        fetchItems: fetchSpy,
      }),
    ]);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(a).toEqual([{ id: 'fresh-1' }]);
    expect(b).toEqual([{ id: 'fresh-1' }]);

    const store2 = createGeoResourceStore<{ id: string }>();
    await idbSet('test-geo-stale', [{ id: 'stale-1' }]);
    const fallbackItems = await loadCachedGeoResource({
      store: store2,
      cacheKey: 'stale-case',
      idbKey: 'test-geo-stale',
      ttlMs: 60_000,
      forceRefresh: true,
      validateItem: (x) => Boolean(x.id),
      fetchItems: async () => {
        throw new Error('Network down');
      },
    });
    expect(fallbackItems).toEqual([{ id: 'stale-1' }]);
  });

  it('PanelErrorBoundary isolates child crashes and recovers on retry', () => {
    const consoleErrSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;

    const FlakyChild: React.FC = () => {
      if (shouldThrow) throw new Error('Test panel crash');
      return <div>Panel kurtarıldı</div>;
    };

    render(
      <PanelErrorBoundary label="Test paneli">
        <FlakyChild />
      </PanelErrorBoundary>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Test paneli yüklenemedi');
    expect(screen.getByText('Test panel crash')).toBeInTheDocument();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: /Yeniden Dene/i }));
    expect(screen.getByText('Panel kurtarıldı')).toBeInTheDocument();

    consoleErrSpy.mockRestore();
  });
});
