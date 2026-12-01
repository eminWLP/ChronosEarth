export type EventCategory =
  | 'catisma'
  | 'diplomasi'
  | 'ekonomi'
  | 'afet'
  | 'teknoloji'
  | 'gundem';

export type SeverityLevel = 'kritik' | 'yuksek' | 'orta' | 'dusuk';

export type SourceScoreTier = 'tumu' | '85plus' | '93plus';

export type TimeRangeOption = '24h' | '3d' | '7d';

export type GlobeViewMode = 'satellite' | 'tactical';

export interface CategoryMeta {
  id: EventCategory;
  label: string;
  shortLabel: string;
  color: string;
  glowColor: string;
  iconName: 'crosshair' | 'diplomacy' | 'trending' | 'alert' | 'cpu' | 'landmark';
  description: string;
}

export interface LeaderInfo {
  name: string;
  title: string;
  since: string | null;
  roleType: 'head_of_state' | 'head_of_government';
  photoUrl?: string | null;
}

export interface ProvinceInfo {
  id: string;
  name: string;
  countryIso3: string;
  lat: number;
  lng: number;
  population?: number;
  areaKm2?: number;
  isCapital?: boolean;
  region?: string;
  plateCode?: string;
  altitude?: number;
}

export interface RegionInfo {
  id: string;
  name: string;
  shortName?: string;
  countryIso3: string;
  centerCity: string;
  provincesList?: string[];
  lat: number;
  lng: number;
  /** Counts are derived from live provider events near this static reference point. */
  /** Static dataset annotation, not a live or verified status. */
  activeEventsCount?: number;
  latestEventTitle?: string;
  eventCategoriesPresent?: EventCategory[];
}

export interface StrategicChokepoint {
  id: string;
  name: string;
  region: string;
  lat: number;
  lng: number;
  significance: string;
}

export interface CountryIntel {
  iso2: string;
  iso3: string;
  numericCode: string;
  nameTr: string;
  officialNameTr: string;
  nameEn: string;
  capitalTr: string;
  regionTr: string;
  subregionTr: string;
  population: number;
  areaKm2: number;
  governmentFormTr: string;
  flagUrl: string;
  lat: number;
  lng: number;
  headOfState: LeaderInfo | null;
  headOfGovernment: LeaderInfo | null;
  wikidataId: string | null;
  provinces?: ProvinceInfo[];
  regions?: RegionInfo[];
}

export interface GeoPolygonGeometry {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: number[][][] | number[][][][];
}

export interface ProvinceFeature {
  type: 'Feature';
  id: string;
  isProvinceFeature: true;
  properties: {
    name: string;
    countryIso3: string;
    countryIso2: string;
    type: string;
    hcKey: string;
    lat: number;
    lng: number;
    population?: number;
    plateCode?: string;
    region?: string;
  };
  geometry: GeoPolygonGeometry;
}

export interface DistrictFeature {
  type: 'Feature';
  id: string;
  isDistrictFeature: true;
  properties: {
    name: string;
    countryIso3: string;
    countryIso2: string;
    type: string;
    shapeId: string;
    lat: number;
    lng: number;
  };
  geometry: GeoPolygonGeometry;
}

export interface DisputedAreaFeature {
  type: 'Feature';
  id: string;
  isDisputedAreaFeature: true;
  properties: {
    name: string;
    nameTr: string;
    administeringCountry: string;
    adminIso3: string;
    sovereign: string;
    note: string;
    type: string;
    lat: number;
    lng: number;
  };
  geometry: GeoPolygonGeometry;
}

export interface CountryFeature {
  type: 'Feature';
  id?: string | number;
  properties: CountryIntel;
  geometry: GeoPolygonGeometry;
}

export interface CountryGeoCollection {
  type: 'FeatureCollection';
  generatedAt: string;
  features: CountryFeature[];
}

export interface IntelEvent {
  id: string;
  titleTr: string;
  originalTitle: string;
  summaryTr: string;
  category: EventCategory;
  severity: SeverityLevel;
  lat: number | null;
  lng: number | null;
  countryIso3: string | null;
  countryNameTr: string;
  locationNameTr: string;
  publishedAt: string;
  sourceDomain: string;
  sourceCountry: string;
  sourceCount: number;
  sourceScore: number;
  url: string;
  imageUrl?: string | null;
  provider: 'GDELT' | 'USGS' | 'EMSC' | 'EONET' | 'NWS' | 'GDACS' | 'SWPC' | 'WIKIMEDIA' | 'SİSTEM';
  magnitude?: number;
  depthKm?: number;
  reviewStatus?: 'reviewed' | 'automatic';
  locationPrecision?: 'exact' | 'approximate' | 'title-mention' | 'unknown';
  sourceName?: string;
  eventType?: string;
}

export interface WorldIntelStats {
  totalEvents: number;
  gdeltCount: number;
  usgsCount: number;
  emscCount?: number;
  eonetCount?: number;
  nwsCount?: number;
  gdacsCount?: number;
  countriesCovered: number;
}

export interface WorldIntelPayload {
  generatedAt: string;
  stats: WorldIntelStats;
  events: IntelEvent[];
}

export type DataSourceId = 'GDELT' | 'USGS' | 'EMSC' | 'EONET' | 'NWS' | 'GDACS' | 'SWPC' | 'WIKIMEDIA';

export interface DataSourceHealth {
  id: DataSourceId;
  label: string;
  status: 'loading' | 'online' | 'stale' | 'error';
  updatedAt: string | null;
  eventCount: number;
  detail: string;
}

export interface FilterState {
  categories: Record<EventCategory, boolean>;
  minSeverity: 'tumu' | 'kritik' | 'yuksek';
  sourceScoreFilter: SourceScoreTier;
  timeRange: TimeRangeOption;
  timelineHours: number;
  searchQuery: string;
  showProvinces: boolean;
  showDistricts?: boolean;
  showDisputedAreas?: boolean;
  showChokepoints: boolean;
  showEventDensity: boolean;
  showCountryChoropleth?: boolean;
  sources: Record<DataSourceId, boolean>;
}

export interface SearchResultItem {
  type: 'country' | 'leader' | 'province' | 'region' | 'chokepoint' | 'event';
  id: string;
  title: string;
  subtitle: string;
  lat: number | null;
  lng: number | null;
  altitude?: number;
  countryIso3?: string;
  country?: CountryIntel;
  province?: ProvinceInfo;
  region?: RegionInfo;
  chokepoint?: StrategicChokepoint;
  event?: IntelEvent;
}
