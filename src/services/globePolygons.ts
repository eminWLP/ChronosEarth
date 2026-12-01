import type { CountryFeature, DisputedAreaFeature, DistrictFeature, ProvinceFeature } from '../types/intel';

export type GlobePolygonFeature = CountryFeature | ProvinceFeature | DistrictFeature | DisputedAreaFeature;

export function getGlobePolygonFeatures(
  countries: CountryFeature[],
  provinces: ProvinceFeature[],
  showProvinces: boolean,
  selectedCountryIso3: string | null,
  districts: DistrictFeature[] = [],
  showDistricts = false,
  disputedAreas: DisputedAreaFeature[] = [],
  showDisputedAreas = false,
): GlobePolygonFeature[] {
  const extra: GlobePolygonFeature[] = [];

  if (showProvinces && selectedCountryIso3 && provinces.length > 0) {
    for (const province of provinces) {
      if (province.properties.countryIso3 === selectedCountryIso3) {
        extra.push(province);
      }
    }
  }

  if (showDistricts && selectedCountryIso3 && districts.length > 0) {
    for (const district of districts) {
      if (district.properties.countryIso3 === selectedCountryIso3) {
        extra.push(district);
      }
    }
  }

  if (showDisputedAreas && disputedAreas.length > 0) {
    extra.push(...disputedAreas);
  }

  return extra.length > 0 ? [...countries, ...extra] : countries;
}
