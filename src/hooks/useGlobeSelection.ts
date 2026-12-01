import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCountryProvincesGeo } from '../services/dataService';
import type {
  CountryIntel,
  IntelEvent,
  ProvinceFeature,
  ProvinceInfo,
  RegionInfo,
  SearchResultItem,
  StrategicChokepoint,
} from '../types/intel';

export type ProvinceLayerStatus = 'idle' | 'loading' | 'available' | 'unavailable';
type ProvinceLayerLoad = { countryIso3: string; status: Exclude<ProvinceLayerStatus, 'idle'> };

export interface GlobeFocusTarget {
  lat: number;
  lng: number;
  altitude?: number;
  nonce: number;
}

/** Küre üzerindeki ülke, il, bölge, boğaz ve olay seçimlerini ile idari sınır yüklemelerini yönetir. */
export function useGlobeSelection(
  countriesList: CountryIntel[],
  setAutoRotate: (value: boolean) => void
) {
  const [selectedCountry, setSelectedCountry] = useState<CountryIntel | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<IntelEvent | null>(null);
  const [selectedProvince, setSelectedProvince] = useState<ProvinceInfo | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<RegionInfo | null>(null);
  const [selectedChokepoint, setSelectedChokepoint] = useState<StrategicChokepoint | null>(null);
  const [provinceFeatures, setProvinceFeatures] = useState<ProvinceFeature[]>([]);
  const [provinceLayerLoad, setProvinceLayerLoad] = useState<ProvinceLayerLoad | null>(null);
  const [focusTarget, setFocusTarget] = useState<GlobeFocusTarget | null>(null);

  useEffect(() => {
    if (!selectedCountry) {
      setProvinceFeatures([]);
      setProvinceLayerLoad(null);
      return;
    }
    let active = true;
    setProvinceFeatures([]);
    setProvinceLayerLoad({ countryIso3: selectedCountry.iso3, status: 'loading' });
    fetchCountryProvincesGeo(selectedCountry.iso2, selectedCountry.iso3)
      .then((feats) => {
        if (!active) return;
        setProvinceFeatures(feats);
        setProvinceLayerLoad({
          countryIso3: selectedCountry.iso3,
          status: feats.length > 0 ? 'available' : 'unavailable',
        });
      })
      .catch(() => {
        if (!active) return;
        setProvinceFeatures([]);
        setProvinceLayerLoad({ countryIso3: selectedCountry.iso3, status: 'unavailable' });
      });
    return () => {
      active = false;
    };
  }, [selectedCountry]);

  const focusNonceRef = useRef(0);

  const provinceLayerStatus: ProvinceLayerStatus = !selectedCountry
    ? 'idle'
    : provinceLayerLoad?.countryIso3 === selectedCountry.iso3
      ? provinceLayerLoad.status
      : 'loading';

  const triggerFocus = useCallback((lat: number, lng: number, altitude = 1.45) => {
    focusNonceRef.current += 1;
    setFocusTarget({ lat, lng, altitude, nonce: focusNonceRef.current });
  }, []);

  const clearSelections = useCallback(() => {
    setSelectedCountry(null);
    setSelectedEvent(null);
    setSelectedProvince(null);
    setSelectedRegion(null);
    setSelectedChokepoint(null);
  }, []);

  const handleSelectCountry = useCallback(
    (country: CountryIntel) => {
      setSelectedEvent(null);
      setSelectedProvince(null);
      setSelectedRegion(null);
      setSelectedChokepoint(null);
      setSelectedCountry(country);
      setAutoRotate(false);
      triggerFocus(country.lat, country.lng, 1.55);
    },
    [setAutoRotate, triggerFocus]
  );

  const handleSelectEvent = useCallback(
    (event: IntelEvent) => {
      setSelectedCountry(null);
      setSelectedProvince(null);
      setSelectedRegion(null);
      setSelectedChokepoint(null);
      setSelectedEvent(event);
      setAutoRotate(false);
      if (event.lat !== null && event.lng !== null) triggerFocus(event.lat, event.lng, 1.28);
    },
    [setAutoRotate, triggerFocus]
  );

  const handleSelectRegion = useCallback(
    (region: RegionInfo) => {
      setSelectedRegion(region);
      setSelectedEvent(null);
      setSelectedProvince(null);
      setSelectedChokepoint(null);
      setAutoRotate(false);
      triggerFocus(region.lat, region.lng, 0.95);
    },
    [setAutoRotate, triggerFocus]
  );

  const handleSelectProvince = useCallback(
    (province: ProvinceInfo) => {
      setSelectedEvent(null);
      setSelectedRegion(null);
      setSelectedChokepoint(null);
      setSelectedProvince(province);
      setAutoRotate(false);
      const country = countriesList.find((c) => c.iso3 === province.countryIso3);
      if (country) setSelectedCountry(country);
      triggerFocus(province.lat, province.lng, province.altitude || 0.75);
    },
    [countriesList, setAutoRotate, triggerFocus]
  );

  const handleSelectChokepoint = useCallback(
    (chokepoint: StrategicChokepoint) => {
      setSelectedCountry(null);
      setSelectedEvent(null);
      setSelectedProvince(null);
      setSelectedRegion(null);
      setSelectedChokepoint(chokepoint);
      setAutoRotate(false);
      triggerFocus(chokepoint.lat, chokepoint.lng, 0.95);
    },
    [setAutoRotate, triggerFocus]
  );

  const handleSelectSearchResult = useCallback(
    (item: SearchResultItem) => {
      if (item.province) handleSelectProvince(item.province);
      else if (item.chokepoint) handleSelectChokepoint(item.chokepoint);
      else if (item.event) handleSelectEvent(item.event);
      else if (item.region) handleSelectRegion(item.region);
      else if (item.country) handleSelectCountry(item.country);
    },
    [handleSelectProvince, handleSelectChokepoint, handleSelectEvent, handleSelectRegion, handleSelectCountry]
  );

  const handleResetView = useCallback(() => {
    clearSelections();
    focusNonceRef.current += 1;
    setFocusTarget({ lat: 39, lng: 35, altitude: 2.1, nonce: focusNonceRef.current });
  }, [clearSelections]);

  const refreshCountryProvinces = useCallback(() => {
    if (!selectedCountry) return;
    const targetIso3 = selectedCountry.iso3;
    setProvinceLayerLoad({ countryIso3: targetIso3, status: 'loading' });
    fetchCountryProvincesGeo(selectedCountry.iso2, targetIso3, { forceRefresh: true })
      .then((feats) => {
        setProvinceFeatures(feats);
        setProvinceLayerLoad({
          countryIso3: targetIso3,
          status: feats.length > 0 ? 'available' : 'unavailable',
        });
      })
      .catch(() => {
        setProvinceLayerLoad({ countryIso3: targetIso3, status: 'unavailable' });
      });
  }, [selectedCountry]);

  return {
    selectedCountry,
    selectedEvent,
    selectedProvince,
    selectedRegion,
    selectedChokepoint,
    provinceFeatures,
    provinceLayerStatus,
    focusTarget,
    clearSelections,
    handleSelectCountry,
    handleSelectEvent,
    handleSelectRegion,
    handleSelectProvince,
    handleSelectChokepoint,
    handleSelectSearchResult,
    handleResetView,
    refreshCountryProvinces,
  };
}
