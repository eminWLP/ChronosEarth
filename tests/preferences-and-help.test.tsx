import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { loadPreferences, savePreferences } from '../src/services/preferencesService';
import { ShortcutsHelpModal } from '../src/components/ShortcutsHelpModal';
import type { FilterState } from '../src/types/intel';

const DEFAULT_FILTERS: FilterState = {
  categories: { catisma: true, diplomasi: true, ekonomi: true, afet: true, teknoloji: true, gundem: true },
  sources: { GDELT: true, USGS: true, EMSC: true, EONET: true, NWS: true, GDACS: true, SWPC: true, WIKIMEDIA: true },
  minSeverity: 'tumu',
  sourceScoreFilter: 'tumu',
  timeRange: '24h',
  timelineHours: 24,
  searchQuery: '',
  showProvinces: true,
  showChokepoints: true,
  showEventDensity: false,
  showCountryChoropleth: false,
};

describe('preferences persistence and shortcuts help modal', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists viewMode, autoRotate, and filters while excluding searchQuery', () => {
    savePreferences({
      viewMode: 'tactical',
      autoRotate: false,
      filters: {
        ...DEFAULT_FILTERS,
        searchQuery: 'Ankara',
        showCountryChoropleth: true,
        timelineHours: 72,
        timeRange: '3d',
      },
    });

    const loaded = loadPreferences(DEFAULT_FILTERS);
    expect(loaded.viewMode).toBe('tactical');
    expect(loaded.autoRotate).toBe(false);
    expect(loaded.filters.searchQuery).toBe('');
    expect(loaded.filters.showCountryChoropleth).toBe(true);
    expect(loaded.filters.timelineHours).toBe(72);
  });

  it('recovers cleanly from corrupted localStorage or partial source maps', () => {
    window.localStorage.setItem('chronosearth-prefs-v1', '{invalid-json');
    expect(loadPreferences(DEFAULT_FILTERS)).toEqual({
      viewMode: 'satellite',
      autoRotate: true,
      filters: DEFAULT_FILTERS,
    });

    window.localStorage.setItem(
      'chronosearth-prefs-v1',
      JSON.stringify({
        viewMode: 'tactical',
        filters: { sources: { USGS: false } },
      })
    );
    const merged = loadPreferences(DEFAULT_FILTERS);
    expect(merged.filters.sources.USGS).toBe(false);
    expect(merged.filters.sources.SWPC).toBe(true);
  });

  it('ShortcutsHelpModal renders accessible dialog with keyboard shortcuts and P-03 rules', () => {
    const onClose = vi.fn();
    render(<ShortcutsHelpModal open onClose={onClose} />);

    expect(screen.getByRole('dialog', { name: /Kısayollar/i })).toBeInTheDocument();
    expect(screen.getByText(/Pimsiz Haberler/i)).toBeInTheDocument();
    expect(screen.getByText('Space')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Yardım penceresini kapat' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
