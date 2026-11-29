import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getGlobePolygonFeatures } from '../src/services/globePolygons';
import type { CountryFeature, ProvinceFeature } from '../src/types/intel';

const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
const componentSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/GlobeCanvas.tsx'), 'utf8');
const filterPanelSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/LeftFilterPanel.tsx'), 'utf8');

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

  it('the app connects its province toggle and loaded country boundaries to the globe', () => {
    expect(appSource).toMatch(/provinceFeatures=\{provinceFeatures\}/);
    expect(appSource).toMatch(/showProvinces=\{filters\.showProvinces\}/);
    expect(componentSource).toMatch(
      /getGlobePolygonFeatures\(countries, provinceFeatures, showProvinces, selectedCountry\?\.iso3 \|\| null\)/
    );
  });

  it('province boundary loading failures and progress are visible in the layer panel', () => {
    expect(appSource).toMatch(
      /provinceLayerLoad\?\.countryIso3\s*===\s*selectedCountry\.iso3[\s\S]*provinceLayerLoad\.status/
    );
    expect(appSource).toMatch(/feats\.length > 0 \? 'available' : 'unavailable'/);
    expect(appSource).toMatch(/\.catch\(\(\) => \{[\s\S]*'unavailable'/);
    expect(filterPanelSource).toMatch(/idari sınırlar yükleniyor/i);
    expect(filterPanelSource).toMatch(/açık sınır verisi bulunamadı/);
    expect(filterPanelSource).toMatch(/aria-live="polite"/);
  });
});
