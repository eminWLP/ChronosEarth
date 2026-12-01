import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { mapSwpcAlertToIntelEvent } from '../src/services/mappers/hazardMappers';
import { explainSourceScore } from '../src/services/sourceScore';
import { findCountryMentionedNews } from '../src/services/eventQuery';
import { CountryEventsTab } from '../src/components/intel/CountryListsTabs';
import type { IntelEvent } from '../src/types/intel';

describe('intelligence expansion (SWPC, SourceScore, P-03 country news)', () => {
  it('maps NOAA SWPC space weather alerts without fabricating coordinates', () => {
    const mapped = mapSwpcAlertToIntelEvent({
      product_id: 'EF3A',
      issue_datetime: '2026-12-01 05:01:48.073',
      message: 'Space Weather Message Code: ALTEF3\r\nSerial Number: 3781\r\nALERT: Electron 2MeV Integral Flux exceeded 1,000pfu',
    });

    expect(mapped).not.toBeNull();
    expect(mapped!.id).toBe('swpc-EF3A-3781');
    expect(mapped!.provider).toBe('SWPC');
    expect(mapped!.lat).toBeNull();
    expect(mapped!.lng).toBeNull();
    expect(mapped!.countryIso3).toBeNull();
    expect(mapped!.locationPrecision).toBe('unknown');
    expect(mapped!.severity).toBe('yuksek');
  });

  it('explains SourceScore transparently for USGS, GDELT, and SWPC', () => {
    const gdelt: IntelEvent = {
      id: 'g-1',
      titleTr: 'Gündem — Test',
      originalTitle: 'Test',
      summaryTr: 'Özet',
      category: 'gundem',
      severity: 'orta',
      lat: null,
      lng: null,
      countryIso3: null,
      countryNameTr: 'Konum belirlenmedi',
      locationNameTr: 'Konum belirlenmedi',
      publishedAt: '2026-12-01T10:00:00Z',
      sourceDomain: 'reuters.com',
      sourceCountry: 'UK',
      sourceCount: 1,
      sourceScore: 94,
      url: 'https://reuters.com/test',
      provider: 'GDELT',
    };
    const info = explainSourceScore(gdelt);
    expect(info.score).toBe(94);
    expect(info.basisLabel).toContain('94/100');
    expect(info.explanation).toContain('doğruluk yüzdesi değildir');
  });

  it('findCountryMentionedNews returns only unlocated GDELT headlines mentioning the country', () => {
    const events: IntelEvent[] = [
      {
        id: 'g-tr',
        titleTr: 'Diplomasi — Ankara talks in Turkey',
        originalTitle: 'Ankara talks in Turkey',
        summaryTr: 'Özet',
        category: 'diplomasi',
        severity: 'orta',
        lat: null,
        lng: null,
        countryIso3: null,
        countryNameTr: 'Konum belirlenmedi',
        locationNameTr: 'Konum belirlenmedi',
        publishedAt: '2026-12-01T10:00:00Z',
        sourceDomain: 'bbc.com',
        sourceCountry: 'UK',
        sourceCount: 1,
        sourceScore: 94,
        url: 'https://bbc.com/1',
        provider: 'GDELT',
      },
      {
        id: 'u-tr',
        titleTr: '4.2 Deprem',
        originalTitle: 'M 4.2',
        summaryTr: 'Özet',
        category: 'afet',
        severity: 'orta',
        lat: 39,
        lng: 35,
        countryIso3: 'TUR',
        countryNameTr: 'Türkiye',
        locationNameTr: 'Ankara',
        publishedAt: '2026-12-01T10:00:00Z',
        sourceDomain: 'earthquake.usgs.gov',
        sourceCountry: 'Küresel',
        sourceCount: 1,
        sourceScore: 99,
        url: 'https://earthquake.usgs.gov/1',
        provider: 'USGS',
      },
    ];

    const mentioned = findCountryMentionedNews(events, { nameEn: 'Turkey', nameTr: 'Türkiye' });
    expect(mentioned.map((e) => e.id)).toEqual(['g-tr']);
  });

  it('CountryEventsTab keeps title-mentioned GDELT news clearly separated from located events', () => {
    const mentioned: IntelEvent = {
      id: 'g-de',
      titleTr: 'Ekonomi — Germany industrial output report',
      originalTitle: 'Germany industrial output report',
      summaryTr: 'Özet',
      category: 'ekonomi',
      severity: 'orta',
      lat: null,
      lng: null,
      countryIso3: null,
      countryNameTr: 'Konum belirlenmedi',
      locationNameTr: 'Konum belirlenmedi',
      publishedAt: '2026-12-01T10:00:00Z',
      sourceDomain: 'dw.com',
      sourceCountry: 'Germany',
      sourceCount: 1,
      sourceScore: 94,
      url: 'https://dw.com/1',
      provider: 'GDELT',
    };

    render(<CountryEventsTab countryEvents={[]} mentionedEvents={[mentioned]} onSelectEvent={vi.fn()} />);
    expect(screen.getByText(/0 kayıt/)).toBeInTheDocument();
    expect(screen.getByText(/Başlıkta Ülke Adı Geçen Haberler \(Konum Doğrulanmadı\)/)).toBeInTheDocument();
    expect(screen.getByText(/Germany industrial output report/)).toBeInTheDocument();
  });
});
