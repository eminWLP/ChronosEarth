import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GlobalFeedPanel } from '../src/components/GlobalFeedPanel';
import type { IntelEvent } from '../src/types/intel';

const nowIso = new Date().toISOString();

const sampleEvents: IntelEvent[] = [
  {
    id: 'ev-1',
    titleTr: 'Ege Denizi Depremi',
    originalTitle: 'M 4.1 - Aegean Sea',
    summaryTr: 'Deprem.',
    category: 'afet',
    severity: 'orta',
    lat: 38.5,
    lng: 26.8,
    countryIso3: 'TUR',
    countryNameTr: 'Türkiye',
    locationNameTr: 'İzmir açıkları',
    publishedAt: nowIso,
    sourceDomain: 'seismicportal.eu',
    sourceCountry: 'Avrupa-Akdeniz',
    sourceCount: 1,
    sourceScore: 95,
    url: 'https://www.seismicportal.eu/eventdetails.html?unid=1',
    provider: 'EMSC',
    locationPrecision: 'exact',
  },
  {
    id: 'ev-2',
    titleTr: 'Ekonomi Konseyi Toplandı',
    originalTitle: 'Economic Council Meets',
    summaryTr: 'GDELT haberi.',
    category: 'ekonomi',
    severity: 'orta',
    lat: null,
    lng: null,
    countryIso3: null,
    countryNameTr: 'Konum belirlenmedi',
    locationNameTr: 'Konum belirlenmedi',
    publishedAt: nowIso,
    sourceDomain: 'reuters.com',
    sourceCountry: 'GBR',
    sourceCount: 1,
    sourceScore: 94,
    url: 'https://reuters.com/test',
    provider: 'GDELT',
    locationPrecision: 'unknown',
  },
];

describe('GlobalFeedPanel', () => {
  it('filters between all, located, and unlocated events and triggers onSelectEvent', () => {
    const onSelectEvent = vi.fn();
    render(
      <GlobalFeedPanel
        open
        events={sampleEvents}
        selectedEventId={null}
        onSelectEvent={onSelectEvent}
        onResetFilters={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('Ege Denizi Depremi')).toBeInTheDocument();
    expect(screen.getByText('Ekonomi Konseyi Toplandı')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Pimsiz \/ Haber/i }));
    expect(screen.queryByText('Ege Denizi Depremi')).not.toBeInTheDocument();
    expect(screen.getByText('Ekonomi Konseyi Toplandı')).toBeInTheDocument();
    expect(screen.getByText(/Koordinat yok · pimsiz kayıt/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText('Ekonomi Konseyi Toplandı'));
    expect(onSelectEvent).toHaveBeenCalledWith(expect.objectContaining({ id: 'ev-2' }));
  });

  it('shows empty state with filter reset action when events list is empty', () => {
    const onResetFilters = vi.fn();
    render(
      <GlobalFeedPanel
        open
        events={[]}
        selectedEventId={null}
        onSelectEvent={vi.fn()}
        onResetFilters={onResetFilters}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Filtreleri Sıfırla/i }));
    expect(onResetFilters).toHaveBeenCalledTimes(1);
  });
});
