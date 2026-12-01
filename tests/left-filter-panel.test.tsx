import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LeftFilterPanel } from '../src/components/LeftFilterPanel';
import type { DataSourceId, EventCategory, FilterState } from '../src/types/intel';

function makeFilters(overrides: Partial<FilterState> = {}): FilterState {
  return {
    categories: {
      catisma: true,
      diplomasi: true,
      ekonomi: true,
      afet: true,
      teknoloji: true,
      gundem: true,
    },
    sources: {
      USGS: true,
      EMSC: true,
      GDELT: true,
      EONET: true,
      NWS: true,
      GDACS: true,
      SWPC: true,
      WIKIMEDIA: true,
    },
    minSeverity: 'tumu',
    timeRange: '24h',
    timelineHours: 24,
    searchQuery: '',
    sourceScoreFilter: 'tumu',
    showProvinces: false,
    showChokepoints: false,
    showEventDensity: false,
    ...overrides,
  };
}

function makeCategoryCounts(): Record<EventCategory, number> {
  return { catisma: 5, diplomasi: 3, ekonomi: 7, afet: 2, teknoloji: 1, gundem: 9 };
}

function makeSourceCounts(): Record<DataSourceId, number> {
  return { USGS: 12, EMSC: 4, GDELT: 44, EONET: 3, NWS: 8, GDACS: 2, SWPC: 1, WIKIMEDIA: 3 };
}

function renderPanel(
  overrides: Partial<FilterState> = {},
  callbacks: Record<string, ReturnType<typeof vi.fn>> = {},
) {
  const fns = {
    onToggleCategory: vi.fn(),
    onToggleSource: vi.fn(),
    onEnableAllCategories: vi.fn(),
    onEnableAllSources: vi.fn(),
    onChangeSeverity: vi.fn(),
    onChangeSourceScore: vi.fn(),
    onToggleProvinces: vi.fn(),
    onToggleChokepoints: vi.fn(),
    onToggleEventDensity: vi.fn(),
    ...callbacks,
  };
  render(
    <LeftFilterPanel
      filters={makeFilters(overrides)}
      categoryCounts={makeCategoryCounts()}
      sourceCounts={makeSourceCounts()}
      densityEventCount={69}
      provinceCountryName={null}
      provinceLayerStatus="idle"
      provinceFeatureCount={0}
      onToggleCategory={fns.onToggleCategory}
      onToggleSource={fns.onToggleSource}
      onEnableAllCategories={fns.onEnableAllCategories}
      onEnableAllSources={fns.onEnableAllSources}
      onChangeSeverity={fns.onChangeSeverity}
      onChangeSourceScore={fns.onChangeSourceScore}
      onToggleProvinces={fns.onToggleProvinces}
      onToggleChokepoints={fns.onToggleChokepoints}
      onToggleEventDensity={fns.onToggleEventDensity}
    />,
  );
  return fns;
}

describe('LeftFilterPanel', () => {
  it('renders panel header and main sections', () => {
    renderPanel();
    expect(screen.getByRole('heading', { name: /İstihbarat Katmanları/i })).toBeInTheDocument();
    expect(screen.getByText(/Coğrafi ve Jeopolitik Katmanlar/i)).toBeInTheDocument();
    expect(screen.getByText(/Olay Kategorileri/i)).toBeInTheDocument();
    expect(screen.getByText('Veri Kaynakları')).toBeInTheDocument();
  });

  it('renders all 6 category buttons with event counts', () => {
    renderPanel();
    expect(screen.getByText('Çatışma ve Güvenlik')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();
  });

  it('calls onToggleCategory when a category button is clicked', () => {
    const fns = renderPanel();
    fireEvent.click(screen.getByText('Çatışma ve Güvenlik'));
    expect(fns.onToggleCategory).toHaveBeenCalledWith('catisma');
  });

  it('calls onToggleSource when a source button is clicked', () => {
    const fns = renderPanel();
    fireEvent.click(screen.getByText('USGS'));
    expect(fns.onToggleSource).toHaveBeenCalledWith('USGS');
  });

  it('calls onChangeSeverity when severity buttons are clicked', () => {
    const fns = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Kritik' }));
    expect(fns.onChangeSeverity).toHaveBeenCalledWith('kritik');

    fireEvent.click(screen.getByRole('button', { name: 'Yüksek+' }));
    expect(fns.onChangeSeverity).toHaveBeenCalledWith('yuksek');

    fireEvent.click(screen.getByRole('button', { name: 'Tümü' }));
    expect(fns.onChangeSeverity).toHaveBeenCalledWith('tumu');
  });

  it('calls onChangeSourceScore when source score buttons are clicked', () => {
    const fns = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /Kaynak puanı 85\+/i }));
    expect(fns.onChangeSourceScore).toHaveBeenCalledWith('85plus');

    fireEvent.click(screen.getByRole('button', { name: /Kaynak puanı 93\+/i }));
    expect(fns.onChangeSourceScore).toHaveBeenCalledWith('93plus');
  });

  it('calls onToggleProvinces when province layer button is clicked', () => {
    const fns = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /İl & Bölge Vektörleri/i }));
    expect(fns.onToggleProvinces).toHaveBeenCalledTimes(1);
  });

  it('calls onToggleChokepoints when chokepoint button is clicked', () => {
    const fns = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /Stratejik Boğazlar & Kanallar/i }));
    expect(fns.onToggleChokepoints).toHaveBeenCalledTimes(1);
  });

  it('calls onToggleEventDensity when density button is clicked', () => {
    const fns = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /Olay Yoğunluğu/i }));
    expect(fns.onToggleEventDensity).toHaveBeenCalledTimes(1);
  });

  it('shows il katmanı kapalı text when provinces are off', () => {
    renderPanel({ showProvinces: false });
    expect(screen.getByRole('status')).toHaveTextContent(/İl katmanı kapalı/i);
  });

  it('shows density count and color scale when event density is enabled', () => {
    renderPanel({ showEventDensity: true });
    expect(screen.getByText(/69 konumlu kayıt/i)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Olay yoğunluğu renk ölçeği/i })).toBeInTheDocument();
  });

  it('collapses panel on button click and expands again', () => {
    renderPanel();
    fireEvent.click(screen.getByLabelText('Paneli daralt'));
    const expandBtn = screen.getByLabelText('Katman panelini aç');
    expect(expandBtn).toBeInTheDocument();
    fireEvent.click(expandBtn);
    expect(screen.getByRole('heading', { name: /İstihbarat Katmanları/i })).toBeInTheDocument();
  });

  it('renders keyboard shortcuts section and EMSC source filter with reset action', () => {
    const fns = renderPanel({
      categories: {
        catisma: false,
        diplomasi: false,
        ekonomi: false,
        afet: false,
        teknoloji: false,
        gundem: false,
      },
    });
    expect(screen.getByText(/EMSC Depremler/i)).toBeInTheDocument();
    expect(screen.getByText(/Hiçbir kategori seçili değil/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tümünü Aç' }));
    expect(fns.onEnableAllCategories).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Komuta Kısayolları/i)).toBeInTheDocument();
    expect(screen.getByText(/Küresel Olay Akışı/i)).toBeInTheDocument();
    expect(screen.getByText(/Hızlı İl\/Ülke Arama/i)).toBeInTheDocument();
    expect(screen.getByText(/Dönüşü Durdur \/ Başlat/i)).toBeInTheDocument();
  });
});
