import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LeftFilterPanel } from '../src/components/LeftFilterPanel';
import { TimelineBar } from '../src/components/TimelineBar';
import { RightIntelPanel } from '../src/components/RightIntelPanel';
import type { CountryIntel, FilterState } from '../src/types/intel';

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
};

const EMPTY_CATS = { catisma: 1, diplomasi: 1, ekonomi: 1, afet: 1, teknoloji: 1, gundem: 1 };
const EMPTY_SRCS = { GDELT: 1, USGS: 1, EMSC: 0, EONET: 0, NWS: 0, GDACS: 0, SWPC: 0, WIKIMEDIA: 0 };

describe('UI & UX design tokens and layout stability', () => {
  it('defines obsidian cartography CSS design tokens in src/index.css', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain('--surface-obsidian:');
    expect(css).toContain('--surface-panel:');
    expect(css).toContain('--surface-elevated:');
    expect(css).toContain('--border-hairline:');
    expect(css).toContain('--accent-ice:');
    expect(css).toContain('--accent-amber:');
    expect(css).toContain('.obsidian-panel');
    expect(css).toContain('.obsidian-bar');
  });

  it('LeftFilterPanel collapses to slim icon rail with working quick layer toggles', () => {
    const onToggleProvinces = vi.fn();
    const onToggleChokepoints = vi.fn();
    const onToggleEventDensity = vi.fn();

    render(
      <LeftFilterPanel
        filters={DEFAULT_FILTERS}
        categoryCounts={EMPTY_CATS}
        sourceCounts={EMPTY_SRCS}
        densityEventCount={0}
        provinceCountryName={null}
        provinceLayerStatus="idle"
        provinceFeatureCount={0}
        onToggleCategory={vi.fn()}
        onToggleSource={vi.fn()}
        onChangeSeverity={vi.fn()}
        onChangeSourceScore={vi.fn()}
        onToggleProvinces={onToggleProvinces}
        onToggleChokepoints={onToggleChokepoints}
        onToggleEventDensity={onToggleEventDensity}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Paneli daralt' }));
    expect(screen.getByLabelText('Katman ve filtre hızlı erişim rayı')).toBeInTheDocument();

    const provBtn = screen.getByRole('button', { name: 'İl ve bölge sınırlarını aç veya kapat' });
    expect(provBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(provBtn);
    expect(onToggleProvinces).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Stratejik boğazlar katmanını aç veya kapat' }));
    expect(onToggleChokepoints).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Olay yoğunluğu katmanını aç veya kapat' }));
    expect(onToggleEventDensity).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Katman panelini aç' }));
    expect(screen.getByText('İstihbarat Katmanları')).toBeInTheDocument();
  });

  it('TimelineBar renders centered compact capsule with working preset and playback controls', () => {
    const onSelectTimeRange = vi.fn();
    const onChangeTimelineHours = vi.fn();

    render(
      <TimelineBar
        timeRange="24h"
        timelineHours={24}
        visibleCount={42}
        onSelectTimeRange={onSelectTimeRange}
        onChangeTimelineHours={onChangeTimelineHours}
      />
    );

    const footer = screen.getByRole('contentinfo');
    expect(footer.className).toContain('mx-auto');
    expect(footer.className).toContain('w-fit');
    expect(screen.getByText('42 olay gösteriliyor')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Son 3 Gün' }));
    expect(onSelectTimeRange).toHaveBeenCalledWith('3d');
  });

  it('RightIntelPanel supports keyboard tab navigation and boundary refresh button', () => {
    const onRefreshBoundaries = vi.fn();
    const country: CountryIntel = {
      iso2: 'DE',
      iso3: 'DEU',
      numericCode: '276',
      nameTr: 'Almanya',
      nameEn: 'Germany',
      officialNameTr: 'Almanya Federal Cumhuriyeti',
      capitalTr: 'Berlin',
      population: 84000000,
      areaKm2: 357022,
      regionTr: 'Avrupa',
      subregionTr: 'Batı Avrupa',
      governmentFormTr: 'Federal Cumhuriyet',
      flagUrl: '',
      headOfState: null,
      headOfGovernment: null,
      wikidataId: 'Q183',
      lat: 51.16,
      lng: 10.45,
      provinces: [],
      regions: [],
    };

    render(
      <RightIntelPanel
        selectedCountry={country}
        selectedEvent={null}
        countryEvents={[]}
        provinceLayerStatus="available"
        onRefreshBoundaries={onRefreshBoundaries}
        onClose={vi.fn()}
        onSelectEvent={vi.fn()}
      />
    );

    const refreshBtn = screen.getByRole('button', { name: /Sınırları Güncelle/i });
    fireEvent.click(refreshBtn);
    expect(onRefreshBoundaries).toHaveBeenCalledTimes(1);

    const tablist = screen.getByRole('tablist', { name: 'Ülke istihbarat sekmeleri' });
    fireEvent.keyDown(tablist, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: /Bölgeler/i })).toHaveAttribute('aria-selected', 'true');
  });
});
