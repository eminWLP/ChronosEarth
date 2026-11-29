import type { CountryFeature, ProvinceFeature } from '../types/intel';

export type GlobePolygonFeature = CountryFeature | ProvinceFeature;

export function getGlobePolygonFeatures(
  countries: CountryFeature[],
  provinces: ProvinceFeature[],
  showProvinces: boolean,
  selectedCountryIso3: string | null,
): GlobePolygonFeature[] {
  if (!showProvinces || !selectedCountryIso3 || provinces.length === 0) return countries;
  const selectedCountryProvinces = provinces.filter((province) => province.properties.countryIso3 === selectedCountryIso3);
  return selectedCountryProvinces.length > 0 ? [...countries, ...selectedCountryProvinces] : countries;
}
