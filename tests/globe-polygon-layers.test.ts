import { describe, it, expect } from 'vitest';
import { getGlobePolygonFeatures } from '../src/services/globePolygons';
import {
  getPolygonAltitude,
  getPolygonCapColor,
  getPolygonSideColor,
  getPolygonStrokeColor,
  type PolygonStyleContext,
} from '../src/services/globePolygonStyles';
import type { CountryFeature, ProvinceFeature } from '../src/types/intel';

describe('globe polygon layers', () => {
  it('province layer toggle controls which polygon features are rendered', () => {
    const countries = [{ id: 'TUR' }, { id: 'GRC' }] as unknown as CountryFeature[];
    const provinces = [
      { id: 'tr-34', isProvinceFeature: true, properties: { countryIso3: 'TUR' } },
      { id: 'gr-attica', isProvinceFeature: true, properties: { countryIso3: 'GRC' } },
    ] as unknown as ProvinceFeature[];

    expect(getGlobePolygonFeatures(countries, provinces, true, 'TUR')).toEqual([...countries, provinces[0]]);
    expect(getGlobePolygonFeatures(countries, provinces, false, 'TUR')).toBe(countries);
    expect(getGlobePolygonFeatures(countries, provinces, true, null)).toBe(countries);
  });

  it('polygon style helpers differentiate selected, hovered, and choropleth states', () => {
    const country = { type: 'Feature', id: 'TUR', properties: { iso3: 'TUR' } } as unknown as CountryFeature;
    const province = {
      type: 'Feature',
      id: 'prov-tr-34',
      isProvinceFeature: true,
      properties: { hcKey: 'tr-34', countryIso3: 'TUR' },
    } as unknown as ProvinceFeature;

    const ctx: PolygonStyleContext = {
      selectedCountryIso3: 'TUR',
      hoveredCountryIso3: null,
      selectedProvinceId: 'tr-34',
      hoveredProvinceId: null,
      viewMode: 'satellite',
      showCountryChoropleth: true,
      countryActivityCounts: new Map([['TUR', 5]]),
      maxCountryActivity: 5,
    };

    expect(getPolygonAltitude(country, ctx)).toBe(0.018);
    expect(getPolygonAltitude(province, ctx)).toBe(0.028);
    expect(getPolygonCapColor(province, ctx)).toBe('rgba(10, 132, 255, 0.45)');
    expect(getPolygonSideColor(province)).toBe('rgba(100, 210, 255, 0.25)');
    expect(getPolygonStrokeColor(country, ctx)).toBe('#38bdf8');
  });
});
