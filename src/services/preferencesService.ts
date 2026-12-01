import type { FilterState, GlobeViewMode } from '../types/intel';

const PREFS_STORAGE_KEY = 'chronosearth-prefs-v1';

export interface PersistedPreferences {
  viewMode: GlobeViewMode;
  autoRotate: boolean;
  filters: Omit<FilterState, 'searchQuery'>;
}

const VALID_SEVERITIES = new Set(['tumu', 'kritik', 'yuksek']);
const VALID_SCORE_TIERS = new Set(['tumu', '93plus', '85plus']);
const VALID_TIME_RANGES = new Set(['24h', '3d', '7d']);

export function loadPreferences(defaultFilters: FilterState): {
  viewMode: GlobeViewMode;
  autoRotate: boolean;
  filters: FilterState;
} {
  const fallback = {
    viewMode: 'satellite' as GlobeViewMode,
    autoRotate: true,
    filters: { ...defaultFilters, searchQuery: '' },
  };
  if (typeof window === 'undefined' || !window.localStorage) return fallback;

  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedPreferences>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const pf = (parsed.filters || {}) as Partial<FilterState>;
    const mergedFilters: FilterState = {
      categories: { ...defaultFilters.categories, ...(pf.categories || {}) },
      sources: { ...defaultFilters.sources, ...(pf.sources || {}) },
      minSeverity: VALID_SEVERITIES.has(String(pf.minSeverity))
        ? (pf.minSeverity as FilterState['minSeverity'])
        : defaultFilters.minSeverity,
      sourceScoreFilter: VALID_SCORE_TIERS.has(String(pf.sourceScoreFilter))
        ? (pf.sourceScoreFilter as FilterState['sourceScoreFilter'])
        : defaultFilters.sourceScoreFilter,
      timeRange: VALID_TIME_RANGES.has(String(pf.timeRange))
        ? (pf.timeRange as FilterState['timeRange'])
        : defaultFilters.timeRange,
      timelineHours:
        typeof pf.timelineHours === 'number' && Number.isFinite(pf.timelineHours) && pf.timelineHours >= 6 && pf.timelineHours <= 168
          ? pf.timelineHours
          : defaultFilters.timelineHours,
      searchQuery: '',
      showProvinces: typeof pf.showProvinces === 'boolean' ? pf.showProvinces : defaultFilters.showProvinces,
      showDistricts:
        typeof pf.showDistricts === 'boolean' ? pf.showDistricts : Boolean(defaultFilters.showDistricts),
      showDisputedAreas:
        typeof pf.showDisputedAreas === 'boolean' ? pf.showDisputedAreas : Boolean(defaultFilters.showDisputedAreas),
      showChokepoints: typeof pf.showChokepoints === 'boolean' ? pf.showChokepoints : defaultFilters.showChokepoints,
      showEventDensity: typeof pf.showEventDensity === 'boolean' ? pf.showEventDensity : defaultFilters.showEventDensity,
      showCountryChoropleth:
        typeof pf.showCountryChoropleth === 'boolean'
          ? pf.showCountryChoropleth
          : Boolean(defaultFilters.showCountryChoropleth),
    };

    return {
      viewMode: parsed.viewMode === 'tactical' ? 'tactical' : 'satellite',
      autoRotate: typeof parsed.autoRotate === 'boolean' ? parsed.autoRotate : true,
      filters: mergedFilters,
    };
  } catch (err) {
    console.debug('Kayıtlı tercihler okunamadı, varsayılanlar kullanılıyor:', err);
    return fallback;
  }
}

export function savePreferences(prefs: {
  viewMode: GlobeViewMode;
  autoRotate: boolean;
  filters: FilterState;
}): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const { searchQuery: _ignoredSearch, ...filtersWithoutSearch } = prefs.filters;
    void _ignoredSearch;
    const payload: PersistedPreferences = {
      viewMode: prefs.viewMode,
      autoRotate: prefs.autoRotate,
      filters: filtersWithoutSearch,
    };
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.debug('Tercihler kaydedilemedi:', err);
  }
}
