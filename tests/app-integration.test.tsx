import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { CountryFeature, DataSourceHealth, IntelEvent, WorldIntelPayload } from '../src/types/intel';

const { mockPayload, mockCountryFeature, mockHealth } = vi.hoisted(() => {
  const now = Date.now();
  const events: IntelEvent[] = [
    {
      id: 'ev-usgs-1',
      titleTr: 'Marmara Denizi Depremi M4.5',
      originalTitle: 'M 4.5 - Sea of Marmara',
      summaryTr: 'Deprem kaydı.',
      category: 'afet',
      severity: 'kritik',
      lat: 40.75,
      lng: 28.9,
      countryIso3: 'TUR',
      countryNameTr: 'Türkiye',
      locationNameTr: 'Marmara, Türkiye',
      publishedAt: new Date(now - 1800_000).toISOString(),
      sourceDomain: 'earthquake.usgs.gov',
      sourceCountry: 'USA',
      sourceCount: 1,
      sourceScore: 97,
      url: 'https://earthquake.usgs.gov/test',
      provider: 'USGS',
      magnitude: 4.5,
      depthKm: 10,
      locationPrecision: 'exact',
    },
    {
      id: 'ev-gdelt-1',
      titleTr: 'Ekonomi Zirvesi Toplandı',
      originalTitle: 'Economic Summit Convened',
      summaryTr: 'Ekonomi haberi.',
      category: 'ekonomi',
      severity: 'orta',
      lat: null,
      lng: null,
      countryIso3: 'DEU',
      countryNameTr: 'Almanya',
      locationNameTr: 'Almanya (genel haber)',
      publishedAt: new Date(now - 3600_000).toISOString(),
      sourceDomain: 'reuters.com',
      sourceCountry: 'GBR',
      sourceCount: 2,
      sourceScore: 95,
      url: 'https://reuters.com/test',
      provider: 'GDELT',
      locationPrecision: 'unknown',
    },
  ];

  const countryFeature: CountryFeature = {
    type: 'Feature',
    properties: {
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
      lat: 39.93,
      lng: 32.85,
      headOfState: null,
      headOfGovernment: null,
      wikidataId: 'Q43',
      provinces: [],
      regions: [],
    },
    geometry: {
      type: 'Polygon',
      coordinates: [[[26, 36], [45, 36], [45, 42], [26, 42], [26, 36]]],
    },
  };

  const payload: WorldIntelPayload = {
    generatedAt: new Date(now).toISOString(),
    stats: { totalEvents: 2, gdeltCount: 1, usgsCount: 1, nwsCount: 0, gdacsCount: 0, countriesCovered: 2 },
    events,
  };

  const health: DataSourceHealth[] = [
    { id: 'USGS', label: 'USGS Depremler', status: 'online', updatedAt: new Date(now).toISOString(), eventCount: 1, detail: 'Aktif' },
    { id: 'EMSC', label: 'EMSC Depremler', status: 'online', updatedAt: new Date(now).toISOString(), eventCount: 0, detail: 'Aktif' },
    { id: 'GDELT', label: 'GDELT Haberler', status: 'online', updatedAt: new Date(now).toISOString(), eventCount: 1, detail: 'Aktif' },
    { id: 'EONET', label: 'NASA EONET Afetler', status: 'online', updatedAt: new Date(now).toISOString(), eventCount: 0, detail: 'Aktif' },
    { id: 'NWS', label: 'ABD NWS Hava Uyarıları', status: 'online', updatedAt: new Date(now).toISOString(), eventCount: 0, detail: 'Aktif' },
    { id: 'GDACS', label: 'GDACS Küresel Afetler', status: 'online', updatedAt: new Date(now).toISOString(), eventCount: 0, detail: 'Aktif' },
  ];

  return { mockPayload: payload, mockCountryFeature: countryFeature, mockHealth: health };
});

vi.mock('../src/components/GlobeCanvas', () => ({
  GlobeCanvas: () => <div data-testid="mock-globe-canvas" />,
}));

vi.mock('../src/services/dataService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/services/dataService')>();
  return {
    ...actual,
    loadInitialData: vi.fn().mockResolvedValue({
      intel: mockPayload,
      countries: {
        type: 'FeatureCollection',
        generatedAt: new Date().toISOString(),
        features: [mockCountryFeature],
      },
      fromCache: false,
    }),
    getCachedSourceHealth: vi.fn().mockResolvedValue(null),
    refreshLiveData: vi.fn().mockResolvedValue({
      intel: mockPayload,
      sources: mockHealth,
      updatedUsgsCount: 1,
      updatedEmscCount: 0,
      updatedGdeltCount: 1,
      updatedEonetCount: 0,
      updatedNwsCount: 0,
      updatedGdacsCount: 0,
    }),
    fetchCountryProvincesGeo: vi.fn().mockResolvedValue([]),
  };
});

import { App } from '../src/App';

describe('App integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads initial and live data, filters events by severity, and opens country panel via search', async () => {
    await act(async () => {
      render(<App />);
    });

    await waitFor(() => {
      expect(screen.getByText('2 olay gösteriliyor')).toBeInTheDocument();
    });

    // Önem seviyesi filtresini 'Kritik' yap → sadece 1 olay kalmalı
    fireEvent.click(screen.getByRole('button', { name: 'Kritik' }));
    await waitFor(() => {
      expect(screen.getByText('1 olay gösteriliyor')).toBeInTheDocument();
    });

    // Arama kutusuna Türkiye yaz ve sonuçtan seç
    const searchInput = screen.getByPlaceholderText(/Ülke, il, şehir/i);
    fireEvent.change(searchInput, { target: { value: 'Türkiye' } });

    const countryResult = await screen.findByText('Türkiye');
    fireEvent.click(countryResult);

    await waitFor(() => {
      expect(screen.getByText('Ülke İstihbarat Profili')).toBeInTheDocument();
    });

    // Aramayı temizle ve önem filtresini Tümü'ne döndür (test içi önceki filtre/arama sızıntısını temizle)
    fireEvent.click(screen.getByLabelText('Aramayı temizle'));
    fireEvent.click(screen.getByRole('button', { name: 'Tümü' }));
    await waitFor(() => {
      expect(screen.getByText('2 olay gösteriliyor')).toBeInTheDocument();
    });

    // Olay Akışı çekmecesini aç ve pimsiz GDELT haberini seç
    fireEvent.click(screen.getByRole('button', { name: /Olay Akışı/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Küresel Olay Akışı' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Ekonomi Zirvesi Toplandı'));
    await waitFor(() => {
      expect(screen.getByText('Olay İstihbarat Dosyası')).toBeInTheDocument();
    });
  });
});
