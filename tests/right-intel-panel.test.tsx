import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RightIntelPanel } from '../src/components/RightIntelPanel';
import type {
  CountryIntel,
  IntelEvent,
  StrategicChokepoint,
} from '../src/types/intel';

function makeCountry(overrides: Partial<CountryIntel> = {}): CountryIntel {
  return {
    iso2: 'TR',
    iso3: 'TUR',
    numericCode: '792',
    nameTr: 'Türkiye',
    officialNameTr: 'Türkiye Cumhuriyeti',
    nameEn: 'Turkey',
    capitalTr: 'Ankara',
    regionTr: 'Asya',
    subregionTr: 'Batı Asya',
    population: 85000000,
    areaKm2: 783562,
    governmentFormTr: 'Cumhuriyet',
    flagUrl: 'https://flagcdn.com/tr.svg',
    lat: 39.9334,
    lng: 32.8597,
    headOfState: { name: 'Recep Tayyip Erdoğan', title: 'Cumhurbaşkanı', since: '2014', roleType: 'head_of_state' },
    headOfGovernment: null,
    wikidataId: 'Q43',
    provinces: [],
    regions: [],
    ...overrides,
  };
}

function makeEvent(overrides: Partial<IntelEvent> = {}): IntelEvent {
  return {
    id: 'evt-001',
    titleTr: 'Test olayı başlığı',
    originalTitle: 'Test event headline',
    summaryTr: 'Test özeti burada.',
    category: 'catisma',
    severity: 'yuksek',
    lat: 39.9,
    lng: 32.8,
    countryIso3: 'TUR',
    countryNameTr: 'Türkiye',
    locationNameTr: 'Ankara, Türkiye',
    publishedAt: new Date(Date.now() - 3600_000).toISOString(),
    sourceDomain: 'bbc.com',
    sourceCountry: 'GBR',
    sourceCount: 3,
    sourceScore: 92,
    url: 'https://bbc.com/news/test',
    provider: 'GDELT',
    locationPrecision: 'approximate',
    ...overrides,
  };
}

function makeChokepoint(overrides: Partial<StrategicChokepoint> = {}): StrategicChokepoint {
  return {
    id: 'choke-001',
    name: 'Boğaziçi',
    region: 'Karadeniz Girişi',
    lat: 41.11,
    lng: 29.07,
    significance: 'Karadeniz–Marmara geçiş noktası',
    ...overrides,
  };
}

function renderPanel(props: Partial<Parameters<typeof RightIntelPanel>[0]> = {}) {
  return render(
    <RightIntelPanel
      selectedCountry={null}
      selectedEvent={null}
      selectedProvince={null}
      selectedRegion={null}
      selectedChokepoint={null}
      countryEvents={[]}
      onClose={vi.fn()}
      onSelectEvent={vi.fn()}
      {...props}
    />,
  );
}

describe('RightIntelPanel', () => {
  it('renders nothing when no selection is provided', () => {
    const { container } = renderPanel();
    expect(container.firstChild).toBeNull();
  });

  it('renders country profile when a country is selected with accessible tablist', () => {
    renderPanel({ selectedCountry: makeCountry() });
    expect(screen.getByText('Ülke İstihbarat Profili')).toBeInTheDocument();
    expect(screen.getByText('Türkiye')).toBeInTheDocument();
    expect(screen.getByRole('tablist')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'İstihbarat' })).toHaveAttribute('aria-selected', 'true');
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn();
    renderPanel({ selectedCountry: makeCountry(), onClose });
    fireEvent.click(screen.getByLabelText('Detay panelini kapat'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders event intel file when an event is selected', () => {
    renderPanel({ selectedEvent: makeEvent(), selectedCountry: null });
    expect(screen.getByText('Olay İstihbarat Dosyası')).toBeInTheDocument();
    expect(screen.getByText('Test olayı başlığı')).toBeInTheDocument();
    expect(screen.getByText(/Kaynak puanı 92\/100/i)).toBeInTheDocument();
    expect(screen.getByText(/Yaklaşık koordinat/i)).toBeInTheDocument();
  });

  it('renders chokepoint file when a chokepoint is selected', () => {
    renderPanel({ selectedChokepoint: makeChokepoint() });
    expect(screen.getByText('Stratejik Boğaz & Kanal Dosyası')).toBeInTheDocument();
    expect(screen.getByText('Boğaziçi')).toBeInTheDocument();
    expect(screen.getByText('Karadeniz–Marmara geçiş noktası')).toBeInTheDocument();
  });

  it('shows country event list in Canlı Akış tab and triggers onSelectEvent', () => {
    const onSelectEvent = vi.fn();
    const events = [
      makeEvent({ id: 'e1', titleTr: 'Birinci olay' }),
      makeEvent({ id: 'e2', titleTr: 'İkinci olay', category: 'afet' }),
    ];
    renderPanel({ selectedCountry: makeCountry(), countryEvents: events, onSelectEvent });

    fireEvent.click(screen.getByRole('tab', { name: /Canlı Akış/i }));
    expect(screen.getByText('Birinci olay')).toBeInTheDocument();
    expect(screen.getByText('İkinci olay')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Birinci olay'));
    expect(onSelectEvent).toHaveBeenCalledWith(expect.objectContaining({ id: 'e1' }));
  });

  it('shows empty state when no events exist in Canlı Akış tab', () => {
    renderPanel({ selectedCountry: makeCountry(), countryEvents: [] });
    fireEvent.click(screen.getByRole('tab', { name: /Canlı Akış/i }));
    expect(screen.getByText(/bu ülkeye ait konumlu olay bulunmuyor/i)).toBeInTheDocument();
  });

  it('shows country profile data: population and government form', () => {
    renderPanel({ selectedCountry: makeCountry() });
    expect(screen.getByText(/85\.000\.000/)).toBeInTheDocument();
    expect(screen.getByText('Cumhuriyet')).toBeInTheDocument();
  });

  it('renders Bölgeler tab when country has regions', () => {
    const country = makeCountry({
      regions: [
        {
          id: 'r1',
          name: 'Marmara',
          countryIso3: 'TUR',
          centerCity: 'İstanbul',
          lat: 41.0,
          lng: 29.0,
        },
      ],
    });
    renderPanel({ selectedCountry: country });
    fireEvent.click(screen.getByRole('tab', { name: /Bölgeler/i }));
    expect(screen.getByText('Marmara')).toBeInTheDocument();
  });

  it('renders EMSC seismic telemetry and copies summary to clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    renderPanel({
      selectedEvent: makeEvent({
        provider: 'EMSC',
        magnitude: 4.7,
        depthKm: 11.2,
        sourceDomain: 'seismicportal.eu',
      }),
    });

    expect(screen.getByText('M 4.7')).toBeInTheDocument();
    expect(screen.getByText('11.2 km')).toBeInTheDocument();
    expect(screen.getByText(/EMSC-CSEM SeismicPortal \(CC BY 4\.0\)/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Özeti ve Kaynağı Kopyala/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0]?.[0]).toContain('Test olayı başlığı');
  });
});
