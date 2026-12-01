import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TopBar } from '../src/components/TopBar';
import type { DataSourceHealth, SearchResultItem } from '../src/types/intel';

function makeSources(statuses: Array<DataSourceHealth['status']>): DataSourceHealth[] {
  const ids: Array<DataSourceHealth['id']> = ['USGS', 'EMSC', 'GDELT', 'EONET', 'NWS', 'GDACS'];
  return ids.map((id, idx) => ({
    id,
    label: id,
    status: statuses[idx] ?? 'online',
    updatedAt: statuses[idx] === 'online' ? '2026-11-26T12:00:00.000Z' : null,
    eventCount: statuses[idx] === 'online' ? 3 : 0,
    detail: statuses[idx] === 'stale' ? 'Ağ hatası' : 'Aktif',
  }));
}

describe('TopBar UI', () => {
  it('renders CHRONOSEARTH branding, partial/offline states, feed toggle, and keyboard combobox navigation', () => {
    const searchInputRef = React.createRef<HTMLInputElement>();
    const onZoomInGlobe = vi.fn();
    const onZoomOutGlobe = vi.fn();
    const onResetView = vi.fn();
    const onRefreshLive = vi.fn();
    const onToggleFeed = vi.fn();
    const onSelectSearchResult = vi.fn();

    const searchResults: SearchResultItem[] = [
      {
        type: 'country',
        id: 'country-TUR',
        title: 'Türkiye',
        subtitle: 'Ülke · Başkent: Ankara',
        lat: 39.9,
        lng: 32.8,
      },
      {
        type: 'chokepoint',
        id: 'choke-istanbul',
        title: 'İstanbul Boğazı',
        subtitle: 'Stratejik Deniz Geçidi',
        lat: 41.1,
        lng: 29.0,
      },
    ];

    const { rerender } = render(
      <TopBar
        totalActiveEvents={12}
        lastUpdated="2026-11-26T12:00:00.000Z"
        timeRange="24h"
        viewMode="tactical"
        autoRotate={false}
        isRefreshing={false}
        sourceHealth={makeSources(['stale', 'stale', 'stale', 'stale', 'stale', 'stale'])}
        sourcePanelOpen={false}
        onToggleSourcePanel={vi.fn()}
        feedOpen={false}
        onToggleFeed={onToggleFeed}
        searchQuery="İs"
        searchResults={searchResults}
        searchInputRef={searchInputRef}
        onSearchChange={vi.fn()}
        onSelectSearchResult={onSelectSearchResult}
        onToggleViewMode={vi.fn()}
        onToggleAutoRotate={vi.fn()}
        onZoomInGlobe={onZoomInGlobe}
        onZoomOutGlobe={onZoomOutGlobe}
        onResetView={onResetView}
        onRefreshLive={onRefreshLive}
      />
    );

    expect(screen.getByRole('heading', { name: 'CHRONOSEARTH' })).toBeInTheDocument();
    expect(screen.getByText('CANLI AKIŞ YOK')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Küreyi yakınlaştır'));
    fireEvent.click(screen.getByLabelText('Küreyi uzaklaştır'));
    fireEvent.click(screen.getByLabelText('Başlangıç görünümüne dön'));
    fireEvent.click(screen.getByRole('button', { name: /Canlı Yenile/i }));
    fireEvent.click(screen.getByRole('button', { name: /Olay Akışı/i }));

    expect(onZoomInGlobe).toHaveBeenCalledTimes(1);
    expect(onZoomOutGlobe).toHaveBeenCalledTimes(1);
    expect(onResetView).toHaveBeenCalledTimes(1);
    expect(onRefreshLive).toHaveBeenCalledTimes(1);
    expect(onToggleFeed).toHaveBeenCalledTimes(1);

    const combobox = screen.getByRole('combobox');
    fireEvent.focus(combobox);
    fireEvent.keyDown(combobox, { key: 'ArrowDown' });
    fireEvent.keyDown(combobox, { key: 'ArrowDown' });
    fireEvent.keyDown(combobox, { key: 'Enter' });
    expect(onSelectSearchResult).toHaveBeenCalledWith(expect.objectContaining({ id: 'choke-istanbul' }));

    rerender(
      <TopBar
        totalActiveEvents={12}
        lastUpdated="2026-11-26T12:00:00.000Z"
        timeRange="24h"
        viewMode="tactical"
        autoRotate={false}
        isRefreshing={false}
        loadedFromCache={true}
        sourceHealth={makeSources(['online', 'online', 'stale', 'online', 'online', 'online'])}
        sourcePanelOpen={true}
        onToggleSourcePanel={vi.fn()}
        feedOpen={false}
        onToggleFeed={onToggleFeed}
        searchQuery=""
        searchResults={[]}
        searchInputRef={searchInputRef}
        onSearchChange={vi.fn()}
        onSelectSearchResult={onSelectSearchResult}
        onToggleViewMode={vi.fn()}
        onToggleAutoRotate={vi.fn()}
        onZoomInGlobe={onZoomInGlobe}
        onZoomOutGlobe={onZoomOutGlobe}
        onResetView={onResetView}
        onRefreshLive={onRefreshLive}
      />
    );

    expect(screen.getByText(/KISMİ AKIŞ · 5\/6/)).toBeInTheDocument();
    expect(screen.getByText(/Avrupa–Akdeniz ağırlıklı · CC BY 4\.0/i)).toBeInTheDocument();
    expect(screen.getByText(/Yalnızca ABD resmi uyarıları.*Yaklaşık uyarı alanı/i)).toBeInTheDocument();
    expect(screen.getByText(/Sağlayıcı hatası: Ağ hatası/i)).toBeInTheDocument();
    expect(screen.getByText(/olayın gerçekleşme zamanı her olayın kendi dosyasında gösterilir/i)).toBeInTheDocument();
    expect(screen.getByText(/Çevrimdışı önbellek verisi gösteriliyor/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Yeniden Dene' }));
    expect(onRefreshLive).toHaveBeenCalledTimes(2);
  });
});
