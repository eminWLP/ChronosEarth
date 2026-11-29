import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GlobalFeedPanel } from './components/GlobalFeedPanel';
import { GlobeErrorBoundary } from './components/GlobeErrorBoundary';
import { LeftFilterPanel } from './components/LeftFilterPanel';
import { RightIntelPanel } from './components/RightIntelPanel';
import { TimelineBar } from './components/TimelineBar';
import { TopBar } from './components/TopBar';
import {
  fetchCountryProvincesGeo,
  filterEvents,
  getCachedSourceHealth,
  loadInitialData,
  refreshLiveData,
  searchAll,
  updateRegionsWithLiveEvents,
} from './services/dataService';
import type {
  CountryFeature,
  CountryIntel,
  EventCategory,
  FilterState,
  GlobeViewMode,
  IntelEvent,
  ProvinceFeature,
  ProvinceInfo,
  RegionInfo,
  SearchResultItem,
  SourceScoreTier,
  StrategicChokepoint,
  TimeRangeOption,
  WorldIntelPayload,
  DataSourceHealth,
} from './types/intel';
import type { GlobeControlActions } from './services/globeControls';
import { countGlobeDensityEvents } from './services/globeDensity';

const GlobeCanvas = lazy(() => import('./components/GlobeCanvas').then((module) => ({ default: module.GlobeCanvas })));

type ProvinceLayerStatus = 'idle' | 'loading' | 'available' | 'unavailable';
type ProvinceLayerLoad = { countryIso3: string; status: Exclude<ProvinceLayerStatus, 'idle'> };

const GlobePlaceholder: React.FC<{ loading?: boolean }> = ({ loading = false }) => (
  <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_45%,#102a46_0%,#06101f_44%,#020617_72%)]">
    <div
      className="relative flex h-[min(62vw,62vh)] w-[min(62vw,62vh)] items-center justify-center rounded-full border border-cyan-300/25 bg-[radial-gradient(circle_at_38%_34%,#194365_0%,#0c2340_42%,#071325_70%,#020617_73%)] shadow-[0_0_80px_rgba(56,189,248,0.18),inset_-20px_-20px_55px_rgba(0,0,0,0.82)]"
      aria-label={loading ? '3B küre yükleniyor' : 'Dünya küresi hazırlanıyor'}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        className="absolute inset-4 h-[calc(100%-2rem)] w-[calc(100%-2rem)] text-cyan-300/20"
      >
        <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="0.75" />
        <ellipse cx="100" cy="100" rx="64" ry="96" fill="none" stroke="currentColor" strokeWidth="0.6" />
        <ellipse cx="100" cy="100" rx="30" ry="96" fill="none" stroke="currentColor" strokeWidth="0.6" />
        <line x1="4" y1="100" x2="196" y2="100" stroke="currentColor" strokeWidth="0.7" />
        <ellipse cx="100" cy="66" rx="90" ry="18" fill="none" stroke="currentColor" strokeWidth="0.55" />
        <ellipse cx="100" cy="134" rx="90" ry="18" fill="none" stroke="currentColor" strokeWidth="0.55" />
      </svg>
      {loading && (
        <span className="relative z-10 rounded-full border border-white/15 bg-slate-950/75 px-4 py-2 text-xs font-mono tracking-widest text-cyan-200 backdrop-blur">
          3D KÜRE HAZIRLANIYOR…
        </span>
      )}
    </div>
  </div>
);

const INITIAL_FILTERS: FilterState = {
  categories: {
    catisma: true,
    diplomasi: true,
    ekonomi: true,
    afet: true,
    teknoloji: true,
    gundem: true,
  },
  sources: { GDELT: true, USGS: true, EMSC: true, EONET: true, NWS: true, GDACS: true },
  minSeverity: 'tumu',
  sourceScoreFilter: 'tumu',
  timeRange: '24h',
  timelineHours: 24,
  searchQuery: '',
  showProvinces: true,
  showChokepoints: true,
  showEventDensity: false,
};

export const App: React.FC = () => {
  const [intelPayload, setIntelPayload] = useState<WorldIntelPayload>({
    generatedAt: new Date().toISOString(),
    stats: { totalEvents: 0, gdeltCount: 0, usgsCount: 0, nwsCount: 0, gdacsCount: 0, countriesCovered: 0 },
    events: [],
  });
  const [countryFeatures, setCountryFeatures] = useState<CountryFeature[]>([]);
  const [initialDataReady, setInitialDataReady] = useState(false);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [viewMode, setViewMode] = useState<GlobeViewMode>('satellite');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [sourceHealth, setSourceHealth] = useState<DataSourceHealth[]>([
    { id: 'USGS', label: 'USGS Depremler', status: 'loading', updatedAt: null, eventCount: 0, detail: 'M2.5+ son gün akışı' },
    { id: 'EMSC', label: 'EMSC Depremler', status: 'loading', updatedAt: null, eventCount: 0, detail: 'Avrupa-Akdeniz M2.5+ (CC BY 4.0)' },
    { id: 'GDELT', label: 'GDELT Haberler', status: 'loading', updatedAt: null, eventCount: 0, detail: 'Küresel haber dizini' },
    { id: 'EONET', label: 'NASA EONET Afetler', status: 'loading', updatedAt: null, eventCount: 0, detail: 'Açık doğal olay kataloğu' },
    { id: 'NWS', label: 'ABD NWS Hava Uyarıları', status: 'loading', updatedAt: null, eventCount: 0, detail: 'ABD resmi aktif hava uyarıları' },
    { id: 'GDACS', label: 'GDACS Küresel Afetler', status: 'loading', updatedAt: null, eventCount: 0, detail: 'Küresel çoklu afet erken uyarısı' },
  ]);
  const [lastLiveCheckAt, setLastLiveCheckAt] = useState<string | null>(null);
  const refreshInFlightRef = useRef(false);
  const bannerTimerRef = useRef<number | null>(null);
  const [sourcePanelOpen, setSourcePanelOpen] = useState(false);
  const [feedOpen, setFeedOpen] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<CountryIntel | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<IntelEvent | null>(null);
  const [selectedProvince, setSelectedProvince] = useState<ProvinceInfo | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<RegionInfo | null>(null);
  const [selectedChokepoint, setSelectedChokepoint] = useState<StrategicChokepoint | null>(null);
  const [provinceFeatures, setProvinceFeatures] = useState<ProvinceFeature[]>([]);
  const [provinceLayerLoad, setProvinceLayerLoad] = useState<ProvinceLayerLoad | null>(null);
  const [focusTarget, setFocusTarget] = useState<{
    lat: number;
    lng: number;
    altitude?: number;
    nonce: number;
  } | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const refreshRef = useRef<() => Promise<void>>(async () => undefined);
  const globeActionsRef = useRef<GlobeControlActions | null>(null);
  const registerGlobeActions = useCallback((actions: GlobeControlActions | null) => {
    globeActionsRef.current = actions;
  }, []);
  const zoomGlobeIn = useCallback(() => globeActionsRef.current?.zoomIn(), []);
  const zoomGlobeOut = useCallback(() => globeActionsRef.current?.zoomOut(), []);

  useEffect(() => {
    let active = true;
    Promise.all([loadInitialData(), getCachedSourceHealth()]).then(([{ intel, countries, fromCache }, cachedSources]) => {
      if (!active) return;
      setIntelPayload(intel);
      setCountryFeatures(countries.features);
      if (cachedSources) setSourceHealth((current) => current.map((source) => ({
        ...source,
        status: 'stale',
        updatedAt: cachedSources[source.id] || null,
        eventCount: intel.events.filter((event) => event.provider === source.id).length,
        detail: 'Son kontrol zamanı yüklendi; yeni kontrol bekleniyor',
      })));
      const latestCheck = Object.values(cachedSources || {})
        .filter((timestamp) => Number.isFinite(Date.parse(timestamp)))
        .sort((left, right) => Date.parse(right) - Date.parse(left))[0] || null;
      setLastLiveCheckAt(latestCheck);
      if (fromCache) {
        setSourceHealth((current) => current.map((source) => ({
          ...source,
          status: 'stale',
          eventCount: intel.events.filter((event) => event.provider === source.id).length,
          detail: 'Önbellekteki son olaylar gösteriliyor; canlı güncelleme bekleniyor',
        })));
      }
      setInitialDataReady(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => () => {
    if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
  }, []);

  // Seçili ülkeye ait il ve bölge vektör poligonlarını dinamik yükle
  useEffect(() => {
    if (!selectedCountry) {
      setProvinceFeatures([]);
      setProvinceLayerLoad(null);
      return;
    }
    let active = true;
    setProvinceFeatures([]);
    setProvinceLayerLoad({ countryIso3: selectedCountry.iso3, status: 'loading' });
    fetchCountryProvincesGeo(selectedCountry.iso2, selectedCountry.iso3).then((feats) => {
      if (!active) return;
      setProvinceFeatures(feats);
      setProvinceLayerLoad({
        countryIso3: selectedCountry.iso3,
        status: feats.length > 0 ? 'available' : 'unavailable',
      });
    }).catch(() => {
      if (!active) return;
      setProvinceFeatures([]);
      setProvinceLayerLoad({ countryIso3: selectedCountry.iso3, status: 'unavailable' });
    });
    return () => {
      active = false;
    };
  }, [selectedCountry]);

  const provinceLayerStatus: ProvinceLayerStatus = !selectedCountry
    ? 'idle'
    : provinceLayerLoad?.countryIso3 === selectedCountry.iso3
      ? provinceLayerLoad.status
      : 'loading';

  const countriesList = useMemo(
    () => countryFeatures.map((f) => f.properties),
    [countryFeatures]
  );

  const filteredEvents = useMemo(
    () => filterEvents(intelPayload.events, filters),
    [intelPayload.events, filters]
  );

  const densityEventCount = useMemo(
    () => countGlobeDensityEvents(filteredEvents),
    [filteredEvents]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<EventCategory, number> = {
      catisma: 0,
      diplomasi: 0,
      ekonomi: 0,
      afet: 0,
      teknoloji: 0,
      gundem: 0,
    };
    for (const ev of intelPayload.events) {
      counts[ev.category] = (counts[ev.category] || 0) + 1;
    }
    return counts;
  }, [intelPayload.events]);

  const sourceCounts = useMemo(() => ({
    GDELT: filteredEvents.filter((event) => event.provider === 'GDELT').length,
    USGS: filteredEvents.filter((event) => event.provider === 'USGS').length,
    EMSC: filteredEvents.filter((event) => event.provider === 'EMSC').length,
    EONET: filteredEvents.filter((event) => event.provider === 'EONET').length,
    NWS: filteredEvents.filter((event) => event.provider === 'NWS').length,
    GDACS: filteredEvents.filter((event) => event.provider === 'GDACS').length,
  }), [filteredEvents]);

  const searchResults = useMemo(
    () => searchAll(filters.searchQuery, countriesList, filteredEvents),
    [filters.searchQuery, countriesList, filteredEvents]
  );

  const countryEvents = useMemo(() => {
    if (!selectedCountry) return [];
    return filteredEvents.filter((ev) => ev.countryIso3 === selectedCountry.iso3);
  }, [filteredEvents, selectedCountry]);

  // Canlı olay akışıyla dinamik olarak güncellenen ülke ve bölge istihbaratı
  const selectedCountryWithLiveRegions = useMemo(() => {
    if (!selectedCountry) return null;
    const baseRegions = selectedCountry.regions || [];
    const dynamicRegions = updateRegionsWithLiveEvents(baseRegions, filteredEvents);
    return {
      ...selectedCountry,
      regions: dynamicRegions,
    };
  }, [selectedCountry, filteredEvents]);

  const triggerFocus = useCallback((lat: number, lng: number, altitude = 1.45) => {
    setFocusTarget({ lat, lng, altitude, nonce: Date.now() });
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
    [triggerFocus]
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
    [triggerFocus]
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
    [triggerFocus]
  );

  const handleSelectProvince = useCallback(
    (province: ProvinceInfo) => {
      setSelectedEvent(null);
      setSelectedRegion(null);
      setSelectedChokepoint(null);
      setSelectedProvince(province);
      setAutoRotate(false);
      // O ilin bağlı olduğu ülkeyi de seç
      const country = countriesList.find((c) => c.iso3 === province.countryIso3);
      if (country) {
        setSelectedCountry(country);
      }
      triggerFocus(province.lat, province.lng, province.altitude || 0.75);
    },
    [countriesList, triggerFocus]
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
    [triggerFocus]
  );

  const handleSelectSearchResult = useCallback(
    (item: SearchResultItem) => {
      if (item.province) {
        handleSelectProvince(item.province);
      } else if (item.chokepoint) {
        handleSelectChokepoint(item.chokepoint);
      } else if (item.event) {
        handleSelectEvent(item.event);
      } else if (item.country) {
        handleSelectCountry(item.country);
      }
    },
    [handleSelectProvince, handleSelectChokepoint, handleSelectCountry, handleSelectEvent]
  );

  const handleRefreshLive = useCallback(async () => {
    if (refreshInFlightRef.current || document.visibilityState === 'hidden') return;
    refreshInFlightRef.current = true;
    setIsRefreshing(true);
    try {
      const refreshed = await refreshLiveData(
        intelPayload,
        countriesList
      );
      setSourceHealth(refreshed.sources);
      setIntelPayload(refreshed.intel);
      const successfulCheckTimes = refreshed.sources
        .filter((source) => source.status === 'online' && source.updatedAt)
        .map((source) => source.updatedAt as string)
        .filter((timestamp) => Number.isFinite(Date.parse(timestamp)));
      if (successfulCheckTimes.length > 0) {
        setLastLiveCheckAt(successfulCheckTimes.sort((left, right) => Date.parse(right) - Date.parse(left))[0]);
      }
      setStatusBanner(
        refreshed.updatedUsgsCount > 0 || refreshed.updatedEmscCount > 0 || refreshed.updatedGdeltCount > 0 || refreshed.updatedEonetCount > 0 || refreshed.updatedNwsCount > 0 || refreshed.updatedGdacsCount > 0
          ? `Canlı akış güncellendi: ${refreshed.updatedUsgsCount} USGS, ${refreshed.updatedEmscCount} EMSC deprem, ${refreshed.updatedGdeltCount} GDELT haber, ${refreshed.updatedEonetCount} NASA EONET, ${refreshed.updatedNwsCount} ABD NWS, ${refreshed.updatedGdacsCount} GDACS.`
          : 'Kaynaklar kontrol edildi; yeni kayıt bulunmadı veya son bilinen veriler korunuyor.'
      );
      if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = window.setTimeout(() => setStatusBanner(null), 4000);
    } catch {
      setSourceHealth((current) => current.map((source) => ({ ...source, status: 'stale', detail: 'İstek başarısız; son bilinen veriler korunuyor' })));
      setStatusBanner('Canlı kaynaklara ulaşılamadı; mevcut olaylar ve önbellek korunuyor.');
      if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = window.setTimeout(() => setStatusBanner(null), 5000);
    } finally {
      refreshInFlightRef.current = false;
      setIsRefreshing(false);
    }
  }, [intelPayload, countriesList]);

  useEffect(() => {
    refreshRef.current = handleRefreshLive;
  }, [handleRefreshLive]);

  // Source TTLs decide which feeds are due; a minute heartbeat never refetches fresh sources.
  useEffect(() => {
    if (!initialDataReady) return;
    const initialTimer = window.setTimeout(() => { void refreshRef.current(); }, 1500);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refreshRef.current();
    }, 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') window.setTimeout(() => void refreshRef.current(), 1000);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [initialDataReady]);

  const clearSelections = useCallback(() => {
    setSelectedCountry(null);
    setSelectedEvent(null);
    setSelectedProvince(null);
    setSelectedRegion(null);
    setSelectedChokepoint(null);
  }, []);

  const handleResetView = useCallback(() => {
    clearSelections();
    setFocusTarget({ lat: 39, lng: 35, altitude: 2.1, nonce: Date.now() });
  }, [clearSelections]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (e.key === '/' && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if ((e.key === 'a' || e.key === 'A') && !isInput && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        clearSelections();
        setFeedOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (isInput && target) {
          target.blur();
          return;
        }
        if (sourcePanelOpen) {
          setSourcePanelOpen(false);
          return;
        }
        if (selectedCountry || selectedEvent || selectedProvince || selectedRegion || selectedChokepoint) {
          clearSelections();
          return;
        }
        if (feedOpen) {
          setFeedOpen(false);
          return;
        }
        handleResetView();
      } else if (e.code === 'Space' && !isInput) {
        e.preventDefault();
        setAutoRotate((prev) => !prev);
      } else if ((e.key === '+' || e.key === '=') && !isInput) {
        e.preventDefault();
        zoomGlobeIn();
      } else if (e.key === '-' && !isInput) {
        e.preventDefault();
        zoomGlobeOut();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    clearSelections,
    feedOpen,
    handleResetView,
    selectedChokepoint,
    selectedCountry,
    selectedEvent,
    selectedProvince,
    selectedRegion,
    sourcePanelOpen,
    zoomGlobeIn,
    zoomGlobeOut,
  ]);

  const handleSelectTimeRange = useCallback((range: TimeRangeOption) => {
    const hoursMap: Record<TimeRangeOption, number> = {
      '24h': 24,
      '3d': 72,
      '7d': 168,
    };
    setFilters((prev) => ({
      ...prev,
      timeRange: range,
      timelineHours: hoursMap[range],
    }));
  }, []);

  const handleChangeTimelineHours = useCallback((hours: number) => {
    const range: TimeRangeOption = hours <= 24 ? '24h' : hours <= 72 ? '3d' : '7d';
    setFilters((prev) => ({
      ...prev,
      timeRange: range,
      timelineHours: hours,
    }));
  }, []);

  const hasDetailSelection = Boolean(
    selectedCountryWithLiveRegions ||
      selectedEvent ||
      selectedProvince ||
      selectedChokepoint
  );

  return (
    <div className="relative flex h-screen w-screen flex-col justify-between overflow-hidden bg-slate-950">
      {initialDataReady ? (
        <GlobeErrorBoundary>
          <Suspense fallback={<GlobePlaceholder loading />}>
            <GlobeCanvas
              countries={countryFeatures}
              provinceFeatures={provinceFeatures}
              showProvinces={filters.showProvinces}
              events={filteredEvents}
              viewMode={viewMode}
              autoRotate={autoRotate}
              selectedCountry={selectedCountryWithLiveRegions}
              selectedEvent={selectedEvent}
              selectedProvince={selectedProvince}
              selectedRegion={selectedRegion}
              selectedChokepoint={selectedChokepoint}
              showChokepoints={filters.showChokepoints}
              showEventDensity={filters.showEventDensity}
              focusTarget={focusTarget}
              onRegisterGlobeActions={registerGlobeActions}
              onSelectCountry={handleSelectCountry}
              onSelectEvent={handleSelectEvent}
              onSelectProvince={handleSelectProvince}
              onSelectRegion={handleSelectRegion}
              onSelectChokepoint={handleSelectChokepoint}
            />
          </Suspense>
        </GlobeErrorBoundary>
      ) : <GlobePlaceholder />}

      <TopBar
        totalActiveEvents={filteredEvents.length}
        lastUpdated={lastLiveCheckAt}
        timeRange={filters.timeRange}
        viewMode={viewMode}
        autoRotate={autoRotate}
        isRefreshing={isRefreshing}
        sourceHealth={sourceHealth}
        sourcePanelOpen={sourcePanelOpen}
        onToggleSourcePanel={() => setSourcePanelOpen((open) => !open)}
        onCloseSourcePanel={() => setSourcePanelOpen(false)}
        feedOpen={feedOpen}
        onToggleFeed={() => {
          if (hasDetailSelection) {
            clearSelections();
            setFeedOpen(true);
          } else {
            setFeedOpen((open) => !open);
          }
        }}
        searchQuery={filters.searchQuery}
        searchResults={searchResults}
        searchInputRef={searchInputRef}
        onSearchChange={(q) => setFilters((prev) => ({ ...prev, searchQuery: q }))}
        onSelectSearchResult={handleSelectSearchResult}
        onToggleViewMode={() =>
          setViewMode((prev) => (prev === 'satellite' ? 'tactical' : 'satellite'))
        }
        onToggleAutoRotate={() => setAutoRotate((prev) => !prev)}
        onZoomInGlobe={zoomGlobeIn}
        onZoomOutGlobe={zoomGlobeOut}
        onResetView={handleResetView}
        onRefreshLive={handleRefreshLive}
      />

      {statusBanner && (
        <div role="status" className="pointer-events-none absolute left-1/2 top-20 z-30 -translate-x-1/2 rounded-full border border-white/25 bg-black/75 px-5 py-2 text-xs font-semibold text-white shadow-liquid-glass backdrop-blur-xl">
          {statusBanner}
        </div>
      )}

      <div className="pointer-events-none flex flex-1 items-start justify-between overflow-hidden">
        <LeftFilterPanel
          filters={filters}
          categoryCounts={categoryCounts}
          sourceCounts={sourceCounts}
          densityEventCount={densityEventCount}
          provinceCountryName={selectedCountry?.nameTr || null}
          provinceLayerStatus={provinceLayerStatus}
          provinceFeatureCount={provinceFeatures.length}
          onToggleSource={(source) => setFilters((prev) => ({ ...prev, sources: { ...prev.sources, [source]: !prev.sources[source] } }))}
          onEnableAllCategories={() =>
            setFilters((prev) => ({
              ...prev,
              categories: { ...INITIAL_FILTERS.categories },
            }))
          }
          onEnableAllSources={() =>
            setFilters((prev) => ({
              ...prev,
              sources: { ...INITIAL_FILTERS.sources },
            }))
          }
          onToggleCategory={(cat) =>
            setFilters((prev) => ({
              ...prev,
              categories: {
                ...prev.categories,
                [cat]: !prev.categories[cat],
              },
            }))
          }
          onChangeSeverity={(minSeverity) =>
            setFilters((prev) => ({ ...prev, minSeverity }))
          }
          onChangeSourceScore={(sourceScoreFilter: SourceScoreTier) =>
            setFilters((prev) => ({ ...prev, sourceScoreFilter }))
          }
          onToggleProvinces={() =>
            setFilters((prev) => ({ ...prev, showProvinces: !prev.showProvinces }))
          }
          onToggleChokepoints={() =>
            setFilters((prev) => ({ ...prev, showChokepoints: !prev.showChokepoints }))
          }
          onToggleEventDensity={() =>
            setFilters((prev) => ({ ...prev, showEventDensity: !prev.showEventDensity }))
          }
        />

        {hasDetailSelection ? (
          <RightIntelPanel
            selectedCountry={selectedCountryWithLiveRegions}
            selectedEvent={selectedEvent}
            selectedProvince={selectedProvince}
            selectedRegion={selectedRegion}
            selectedChokepoint={selectedChokepoint}
            countryEvents={countryEvents}
            onClose={clearSelections}
            onSelectEvent={handleSelectEvent}
            onSelectProvince={handleSelectProvince}
            onSelectRegion={handleSelectRegion}
          />
        ) : (
          <GlobalFeedPanel
            open={feedOpen}
            events={filteredEvents}
            selectedEventId={selectedEvent?.id || null}
            onSelectEvent={handleSelectEvent}
            onResetFilters={() => setFilters(INITIAL_FILTERS)}
            onClose={() => setFeedOpen(false)}
          />
        )}
      </div>

      <TimelineBar
        timeRange={filters.timeRange}
        timelineHours={filters.timelineHours}
        visibleCount={filteredEvents.length}
        onSelectTimeRange={handleSelectTimeRange}
        onChangeTimelineHours={handleChangeTimelineHours}
      />
    </div>
  );
};

export default App;
