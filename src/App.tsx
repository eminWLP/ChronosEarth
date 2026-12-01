import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GlobalFeedPanel } from './components/GlobalFeedPanel';
import { GlobeErrorBoundary } from './components/GlobeErrorBoundary';
import { LeftFilterPanel } from './components/LeftFilterPanel';
import { RightIntelPanel } from './components/RightIntelPanel';
import { ShortcutsHelpModal } from './components/ShortcutsHelpModal';
import { TimelineBar } from './components/TimelineBar';
import { TopBar } from './components/TopBar';
import { useGlobeSelection } from './hooks/useGlobeSelection';
import { useWatchlist } from './hooks/useWatchlist';
import { useWorldIntelData } from './hooks/useWorldIntelData';
import { filterEvents, findCountryMentionedNews, searchAll, updateRegionsWithLiveEvents } from './services/dataService';
import { deriveRegionsFromProvinces, provinceFeaturesToInfo } from './services/dynamicRegions';
import { loadPreferences, savePreferences } from './services/preferencesService';
import type { GlobeControlActions } from './services/globeControls';
import { countGlobeDensityEvents } from './services/globeDensity';
import type {
  EventCategory,
  FilterState,
  GlobeViewMode,
  SourceScoreTier,
  TimeRangeOption,
} from './types/intel';

const GlobeCanvas = lazy(() =>
  import('./components/GlobeCanvas').then((module) => ({ default: module.GlobeCanvas }))
);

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
  sources: { GDELT: true, USGS: true, EMSC: true, EONET: true, NWS: true, GDACS: true, SWPC: true, WIKIMEDIA: true },
  minSeverity: 'tumu',
  sourceScoreFilter: 'tumu',
  timeRange: '24h',
  timelineHours: 24,
  searchQuery: '',
  showProvinces: true,
  showDistricts: false,
  showDisputedAreas: false,
  showChokepoints: true,
  showEventDensity: false,
  showCountryChoropleth: false,
};

export const App: React.FC = () => {
  const [initialPrefs] = useState(() => loadPreferences(INITIAL_FILTERS));
  const [filters, setFilters] = useState<FilterState>(initialPrefs.filters);
  const [viewMode, setViewMode] = useState<GlobeViewMode>(initialPrefs.viewMode);
  const [autoRotate, setAutoRotate] = useState<boolean>(initialPrefs.autoRotate);
  const [sourcePanelOpen, setSourcePanelOpen] = useState(false);
  const [feedOpen, setFeedOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    savePreferences({ filters, viewMode, autoRotate });
  }, [filters, viewMode, autoRotate]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const globeActionsRef = useRef<GlobeControlActions | null>(null);
  const registerGlobeActions = useCallback((actions: GlobeControlActions | null) => {
    globeActionsRef.current = actions;
  }, []);
  const zoomGlobeIn = useCallback(() => globeActionsRef.current?.zoomIn(), []);
  const zoomGlobeOut = useCallback(() => globeActionsRef.current?.zoomOut(), []);

  const {
    intelPayload,
    countryFeatures,
    countriesList,
    initialDataReady,
    loadedFromCache,
    isRefreshing,
    sourceHealth,
    lastLiveCheckAt,
    statusBanner,
    handleRefreshLive,
  } = useWorldIntelData();

  const {
    selectedCountry,
    selectedEvent,
    selectedProvince,
    selectedRegion,
    selectedChokepoint,
    selectedDisputedArea,
    provinceFeatures,
    provinceLayerStatus,
    districtFeatures,
    districtLayerStatus,
    disputedAreas,
    disputedLayerStatus,
    focusTarget,
    clearSelections,
    handleSelectCountry,
    handleSelectEvent,
    handleSelectRegion,
    handleSelectProvince,
    handleSelectChokepoint,
    handleSelectDisputedArea,
    handleSelectSearchResult,
    handleResetView,
    refreshCountryProvinces,
  } = useGlobeSelection(countriesList, setAutoRotate, {
    showDistricts: Boolean(filters.showDistricts),
    showDisputedAreas: Boolean(filters.showDisputedAreas),
  });

  const {
    watchlist,
    toggleCountry: toggleWatchCountry,
    toggleEvent: toggleWatchEvent,
    isCountryWatched,
    isEventWatched,
  } = useWatchlist();

  const watchedCountries = useMemo(
    () =>
      watchlist.countryIso3s
        .map((iso) => countriesList.find((c) => c.iso3.toUpperCase() === iso))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [watchlist.countryIso3s, countriesList]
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
    SWPC: filteredEvents.filter((event) => event.provider === 'SWPC').length,
    WIKIMEDIA: filteredEvents.filter((event) => event.provider === 'WIKIMEDIA').length,
  }), [filteredEvents]);

  const searchResults = useMemo(
    () => searchAll(filters.searchQuery, countriesList, filteredEvents),
    [filters.searchQuery, countriesList, filteredEvents]
  );

  const countryEvents = useMemo(() => {
    if (!selectedCountry) return [];
    return filteredEvents.filter((ev) => ev.countryIso3 === selectedCountry.iso3);
  }, [filteredEvents, selectedCountry]);

  const countryMentionedEvents = useMemo(() => {
    if (!selectedCountry) return [];
    return findCountryMentionedNews(filteredEvents, selectedCountry);
  }, [filteredEvents, selectedCountry]);

  const disputedAreaEvents = useMemo(() => {
    if (!selectedDisputedArea) return [];
    const { lat, lng } = selectedDisputedArea.properties;
    return filteredEvents.filter((ev) => {
      if (ev.lat === null || ev.lng === null) return false;
      const dLat = (ev.lat - lat) * 111;
      const dLng = (ev.lng - lng) * 111 * Math.cos((lat * Math.PI) / 180);
      return Math.hypot(dLat, dLng) <= 280;
    });
  }, [filteredEvents, selectedDisputedArea]);

  const selectedCountryWithLiveRegions = useMemo(() => {
    if (!selectedCountry) return null;
    const matchingFeatures = provinceFeatures.filter(
      (f) => f.properties.countryIso3 === selectedCountry.iso3
    );
    const dynamicProvinces =
      matchingFeatures.length > 0
        ? provinceFeaturesToInfo(matchingFeatures)
        : selectedCountry.provinces || [];
    const baseRegions =
      matchingFeatures.length > 0
        ? deriveRegionsFromProvinces(selectedCountry.iso3, dynamicProvinces)
        : selectedCountry.regions || [];
    return {
      ...selectedCountry,
      provinces: dynamicProvinces,
      regions: updateRegionsWithLiveEvents(baseRegions, filteredEvents),
    };
  }, [selectedCountry, provinceFeatures, filteredEvents]);

  const keyStateRef = useRef({
    clearSelections,
    feedOpen,
    helpOpen,
    handleResetView,
    hasSelection: Boolean(
      selectedCountry || selectedEvent || selectedProvince || selectedRegion || selectedChokepoint || selectedDisputedArea
    ),
    sourcePanelOpen,
    zoomGlobeIn,
    zoomGlobeOut,
  });
  keyStateRef.current = {
    clearSelections,
    feedOpen,
    helpOpen,
    handleResetView,
    hasSelection: Boolean(
      selectedCountry || selectedEvent || selectedProvince || selectedRegion || selectedChokepoint || selectedDisputedArea
    ),
    sourcePanelOpen,
    zoomGlobeIn,
    zoomGlobeOut,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      const current = keyStateRef.current;

      if (e.key === '?' && !isInput) {
        e.preventDefault();
        setHelpOpen((prev) => !prev);
      } else if (e.key === '/' && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if ((e.key === 'a' || e.key === 'A') && !isInput && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        current.clearSelections();
        setFeedOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (current.helpOpen) {
          setHelpOpen(false);
          return;
        }
        if (isInput && target) {
          target.blur();
          return;
        }
        if (current.sourcePanelOpen) {
          setSourcePanelOpen(false);
          return;
        }
        if (current.hasSelection) {
          current.clearSelections();
          return;
        }
        if (current.feedOpen) {
          setFeedOpen(false);
          return;
        }
        current.handleResetView();
      } else if (e.code === 'Space' && !isInput) {
        e.preventDefault();
        setAutoRotate((prev) => !prev);
      } else if ((e.key === '+' || e.key === '=') && !isInput) {
        e.preventDefault();
        current.zoomGlobeIn();
      } else if (e.key === '-' && !isInput) {
        e.preventDefault();
        current.zoomGlobeOut();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectTimeRange = useCallback((range: TimeRangeOption) => {
    const hoursMap: Record<TimeRangeOption, number> = { '24h': 24, '3d': 72, '7d': 168 };
    setFilters((prev) => ({ ...prev, timeRange: range, timelineHours: hoursMap[range] }));
  }, []);

  const handleChangeTimelineHours = useCallback((hours: number) => {
    const range: TimeRangeOption = hours <= 24 ? '24h' : hours <= 72 ? '3d' : '7d';
    setFilters((prev) => ({ ...prev, timeRange: range, timelineHours: hours }));
  }, []);

  const hasDetailSelection = Boolean(
    selectedCountryWithLiveRegions || selectedEvent || selectedProvince || selectedChokepoint || selectedDisputedArea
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
              districtFeatures={districtFeatures}
              showDistricts={Boolean(filters.showDistricts)}
              disputedAreas={disputedAreas}
              showDisputedAreas={Boolean(filters.showDisputedAreas)}
              events={filteredEvents}
              viewMode={viewMode}
              autoRotate={autoRotate}
              showChokepoints={filters.showChokepoints}
              showEventDensity={filters.showEventDensity}
              showCountryChoropleth={filters.showCountryChoropleth}
              selectedCountry={selectedCountryWithLiveRegions}
              selectedEvent={selectedEvent}
              selectedChokepoint={selectedChokepoint}
              selectedDisputedArea={selectedDisputedArea}
              focusTarget={focusTarget}
              onSelectCountry={handleSelectCountry}
              onSelectEvent={handleSelectEvent}
              onSelectRegion={handleSelectRegion}
              onSelectChokepoint={handleSelectChokepoint}
              onSelectDisputedArea={handleSelectDisputedArea}
              onRegisterGlobeActions={registerGlobeActions}
            />
          </Suspense>
        </GlobeErrorBoundary>
      ) : (
        <GlobePlaceholder />
      )}

      <TopBar
        totalActiveEvents={filteredEvents.length}
        lastUpdated={lastLiveCheckAt}
        timeRange={filters.timeRange}
        viewMode={viewMode}
        autoRotate={autoRotate}
        isRefreshing={isRefreshing}
        loadedFromCache={loadedFromCache}
        sourceHealth={sourceHealth}
        sourcePanelOpen={sourcePanelOpen}
        onToggleSourcePanel={() => setSourcePanelOpen((prev) => !prev)}
        onCloseSourcePanel={() => setSourcePanelOpen(false)}
        feedOpen={feedOpen}
        onToggleFeed={() => {
          clearSelections();
          setFeedOpen((prev) => !prev);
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
        onOpenHelp={() => setHelpOpen(true)}
      />

      {statusBanner && (
        <div role="status" className="pointer-events-none mx-auto mt-2 z-30 w-fit max-w-[calc(100vw-28px)] rounded-full border border-white/25 bg-black/75 px-5 py-2 text-xs font-semibold text-white shadow-liquid-glass backdrop-blur-xl">
          {statusBanner}
        </div>
      )}

      <div className="pointer-events-none flex min-h-0 flex-1 items-start justify-between gap-2 overflow-hidden pb-2">
        <LeftFilterPanel
          filters={filters}
          categoryCounts={categoryCounts}
          sourceCounts={sourceCounts}
          densityEventCount={densityEventCount}
          provinceCountryName={selectedCountry?.nameTr || null}
          provinceLayerStatus={provinceLayerStatus}
          provinceFeatureCount={provinceFeatures.length}
          districtLayerStatus={districtLayerStatus}
          districtFeatureCount={districtFeatures.length}
          disputedLayerStatus={disputedLayerStatus}
          disputedAreaCount={disputedAreas.length}
          onToggleSource={(source) =>
            setFilters((prev) => ({
              ...prev,
              sources: { ...prev.sources, [source]: !prev.sources[source] },
            }))
          }
          onEnableAllCategories={() =>
            setFilters((prev) => ({ ...prev, categories: { ...INITIAL_FILTERS.categories } }))
          }
          onEnableAllSources={() =>
            setFilters((prev) => ({ ...prev, sources: { ...INITIAL_FILTERS.sources } }))
          }
          onToggleCategory={(cat) =>
            setFilters((prev) => ({
              ...prev,
              categories: { ...prev.categories, [cat]: !prev.categories[cat] },
            }))
          }
          onChangeSeverity={(minSeverity) => setFilters((prev) => ({ ...prev, minSeverity }))}
          onChangeSourceScore={(sourceScoreFilter: SourceScoreTier) =>
            setFilters((prev) => ({ ...prev, sourceScoreFilter }))
          }
          onToggleProvinces={() =>
            setFilters((prev) => ({ ...prev, showProvinces: !prev.showProvinces }))
          }
          onToggleDistricts={() =>
            setFilters((prev) => ({ ...prev, showDistricts: !prev.showDistricts }))
          }
          onToggleDisputedAreas={() =>
            setFilters((prev) => ({ ...prev, showDisputedAreas: !prev.showDisputedAreas }))
          }
          onToggleChokepoints={() =>
            setFilters((prev) => ({ ...prev, showChokepoints: !prev.showChokepoints }))
          }
          onToggleEventDensity={() =>
            setFilters((prev) => ({ ...prev, showEventDensity: !prev.showEventDensity }))
          }
          onToggleCountryChoropleth={() =>
            setFilters((prev) => ({ ...prev, showCountryChoropleth: !prev.showCountryChoropleth }))
          }
        />

        {hasDetailSelection ? (
          <RightIntelPanel
            selectedCountry={selectedCountryWithLiveRegions}
            selectedEvent={selectedEvent}
            selectedProvince={selectedProvince}
            selectedRegion={selectedRegion}
            selectedChokepoint={selectedChokepoint}
            selectedDisputedArea={selectedDisputedArea}
            disputedAreaEvents={disputedAreaEvents}
            countryEvents={countryEvents}
            countryMentionedEvents={countryMentionedEvents}
            provinceLayerStatus={provinceLayerStatus}
            isCountryWatched={isCountryWatched(selectedCountry?.iso3)}
            isEventWatched={isEventWatched(selectedEvent?.id)}
            onToggleWatchCountry={toggleWatchCountry}
            onToggleWatchEvent={toggleWatchEvent}
            onRefreshBoundaries={refreshCountryProvinces}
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
            watchedCountries={watchedCountries}
            watchedEvents={watchlist.events}
            onSelectEvent={handleSelectEvent}
            onSelectCountry={handleSelectCountry}
            onUnwatchCountry={toggleWatchCountry}
            onUnwatchEvent={toggleWatchEvent}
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

      <ShortcutsHelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
};

export default App;
