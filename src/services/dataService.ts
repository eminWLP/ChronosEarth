import { STRATEGIC_CHOKEPOINTS } from '../data/chokepoints';
import { LEADER_PORTRAITS } from '../data/leaderPortraits';
import { ALL_PROVINCES, TURKEY_PROVINCES, getProvincesByCountry } from '../data/provinces';
import { GLOBAL_REGIONS, getRegionsByCountry } from '../data/regions';
import {
  CATEGORY_META,
  calcDistanceKm,
  filterEvents,
  getCategorySvg,
  searchAll,
  updateRegionsWithLiveEvents,
} from './eventQuery';
import { formatDateTimeTr, formatNumberTr, formatRelativeTimeTr } from './formattersTr';
import { resolveInitialData } from './initialDataResolver';
import {
  classifyLiveHeadline,
  deduplicateSeismicEvents,
  findMentionedCountry,
  getGdeltLocationEvidence,
  getPublisherSourceScore,
  hashStableId,
  mapEmscFeatureToIntelEvent,
  mapEonetEventToIntelEvent,
  mapGdacsFeatureToIntelEvent,
  mapGdeltArticleToIntelEvent,
  mapNwsAlertToIntelEvent,
  mapUsgsFeatureToIntelEvent,
  mergeEventsForRefreshedProviders,
  parseClientGdeltDate,
  type EmscFeature,
  type EmscGeoJson,
  type EonetResponse,
  type GdacsFeature,
  type GdacsResponse,
  type GdeltDocResponse,
  type NwsAlertFeature,
  type NwsAlertsResponse,
  type UsgsGeoJson,
} from './providerMappers';
import { isSourceCacheFresh } from './sourceCachePolicy';
import type {
  CountryFeature,
  CountryGeoCollection,
  CountryIntel,
  IntelEvent,
  ProvinceFeature,
  WorldIntelPayload,
  DataSourceHealth,
} from '../types/intel';

export {
  ALL_PROVINCES,
  CATEGORY_META,
  GLOBAL_REGIONS,
  STRATEGIC_CHOKEPOINTS,
  calcDistanceKm,
  classifyLiveHeadline,
  deduplicateSeismicEvents,
  filterEvents,
  findMentionedCountry,
  formatDateTimeTr,
  formatNumberTr,
  formatRelativeTimeTr,
  getCategorySvg,
  getGdeltLocationEvidence,
  getProvincesByCountry,
  getPublisherSourceScore,
  getRegionsByCountry,
  hashStableId,
  mapEmscFeatureToIntelEvent,
  mapEonetEventToIntelEvent,
  mapGdacsFeatureToIntelEvent,
  mapGdeltArticleToIntelEvent,
  mapNwsAlertToIntelEvent,
  mapUsgsFeatureToIntelEvent,
  mergeEventsForRefreshedProviders,
  parseClientGdeltDate,
  searchAll,
  updateRegionsWithLiveEvents,
};
export type { EmscFeature, GdacsFeature, NwsAlertFeature };

const provinceGeoMemoryCache = new Map<string, ProvinceFeature[]>();

// GeoJSON RFC 7946 standardına göre halka alanını hesaplar
function signedRingArea(ring: number[][]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const p1 = ring[i];
    const p2 = ring[i + 1];
    if (p1 && p2 && p1.length >= 2 && p2.length >= 2) {
      sum += (p2[0] - p1[0]) * (p2[1] + p1[1]);
    }
  }
  return sum;
}

// ThreeGlobe küresel poligonlarında ters harita sarılmasını önlemek için CCW yönlendirmesi
function rewindRing(ring: number[][], shouldBeCCW: boolean): number[][] {
  const isCCW = signedRingArea(ring) < 0;
  if (isCCW !== shouldBeCCW) {
    return ring.slice().reverse();
  }
  return ring;
}

function normalizeGeometry(geom: any): any {
  if (!geom || !geom.type || !geom.coordinates) return geom;
  if (geom.type === 'Polygon') {
    return {
      type: 'Polygon',
      coordinates: geom.coordinates.map((ring: number[][], idx: number) =>
        rewindRing(ring, idx === 0)
      ),
    };
  }
  if (geom.type === 'MultiPolygon') {
    return {
      type: 'MultiPolygon',
      coordinates: geom.coordinates.map((poly: number[][][]) =>
        poly.map((ring: number[][], idx: number) => rewindRing(ring, idx === 0))
      ),
    };
  }
  return geom;
}

// Koordinatların kesinlikle WGS84 coğrafi derece (-180..180, -90..90) olduğunu doğrular
export function isStrictWgs84Feature(feature: any): boolean {
  if (!feature || !feature.geometry || !feature.geometry.coordinates) return false;
  let allValid = true;
  let pointCount = 0;

  function walk(arr: any) {
    if (!allValid) return;
    if (Array.isArray(arr) && arr.length >= 2 && typeof arr[0] === 'number' && typeof arr[1] === 'number') {
      pointCount++;
      const lng = arr[0];
      const lat = arr[1];
      if (Math.abs(lng) > 180.05 || Math.abs(lat) > 90.05 || isNaN(lng) || isNaN(lat)) {
        allValid = false;
      }
    } else if (Array.isArray(arr)) {
      for (const item of arr) walk(item);
    }
  }

  walk(feature.geometry.coordinates);
  return allValid && pointCount > 3;
}

function extractGeometryCenter(geometry: any): { lat: number; lng: number } {
  try {
    let sample = geometry.coordinates;
    while (Array.isArray(sample) && sample.length > 0 && Array.isArray(sample[0])) {
      sample = sample[0];
    }
    if (Array.isArray(sample) && sample.length >= 2) {
      return { lng: Number(sample[0]) || 0, lat: Number(sample[1]) || 0 };
    }
  } catch {
    // fallback
  }
  return { lat: 0, lng: 0 };
}

export async function fetchCountryProvincesGeo(
  iso2: string,
  iso3: string
): Promise<ProvinceFeature[]> {
  const code = (iso2 || '').toLowerCase().trim();
  const code3 = (iso3 || '').toUpperCase().trim();
  if (!code && !code3) return [];

  const cacheKey = code || code3.toLowerCase();

  if (provinceGeoMemoryCache.has(cacheKey)) {
    return provinceGeoMemoryCache.get(cacheKey)!;
  }

  // Önbellekten okurken kesinlikle WGS84 doğrulaması yap
  const cached = await idbGet<ProvinceFeature[]>('prov-geo-v5-' + cacheKey);
  if (
    cached &&
    Array.isArray(cached.payload) &&
    cached.payload.length > 0 &&
    cached.payload.every(isStrictWgs84Feature)
  ) {
    provinceGeoMemoryCache.set(cacheKey, cached.payload);
    return cached.payload;
  }

  let rawData: any = null;

  // 1. Türkiye için doğrulanmış ve CCW rewound yerel WGS84 veri seti
  if (code === 'tr' || code3 === 'TUR') {
    try {
      rawData = await fetchJsonWithTimeout<any>('./data/provinces/tr.json', 4000);
    } catch {
      rawData = await fetchJsonWithTimeout<any>('/data/provinces/tr.json', 4000);
    }
  }

  // 2. Küresel tüm ülkeler için geoBoundaries açık kaynak idari sınırları (ADM1 WGS84)
  if (!rawData || !Array.isArray(rawData?.features)) {
    if (code3) {
      try {
        const directUrl = `https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/${code3}/ADM1/geoBoundaries-${code3}-ADM1_simplified.geojson`;
        rawData = await fetchJsonWithTimeout<any>(directUrl, 7000);
      } catch {
        // yedek API sorgusu
        try {
          const metaUrl = `https://www.geoboundaries.org/api/current/gbOpen/${code3}/ADM1/`;
          const meta = await fetchJsonWithTimeout<{ simplifiedGeometryGeoJSON?: string }>(metaUrl, 4000);
          if (meta?.simplifiedGeometryGeoJSON) {
            rawData = await fetchJsonWithTimeout<any>(meta.simplifiedGeometryGeoJSON, 7000);
          }
        } catch {
          // sessiz geç
        }
      }
    }
  }

  if (!rawData || !Array.isArray(rawData?.features)) {
    return [];
  }

  const trMetaByName = new Map(TURKEY_PROVINCES.map((p) => [p.name.toLowerCase(), p]));

  // Yalnızca kesin WGS84 olan poligonları al ve geometriyi normalize et
  const validFeatures = rawData.features.filter(isStrictWgs84Feature);

  const features: ProvinceFeature[] = validFeatures.map((f: any, idx: number) => {
    const p = f.properties || {};
    const provName = p.shapeName || p.name || p.NAME || `Bölge ${idx + 1}`;
    const trMeta = (code === 'tr' || code3 === 'TUR') ? trMetaByName.get(provName.toLowerCase()) : null;
    const center = extractGeometryCenter(f.geometry);
    const normalizedGeom = normalizeGeometry(f.geometry);

    return {
      type: 'Feature' as const,
      id: `prov-${code || code3.toLowerCase()}-${p.shapeISO || p['hc-key'] || p.plate || idx}`,
      isProvinceFeature: true as const,
      geometry: normalizedGeom,
      properties: {
        name: provName,
        countryIso3: code3 || iso3.toUpperCase(),
        countryIso2: code.toUpperCase(),
        type: p.shapeType || p.type || p['type-en'] || (code === 'tr' ? 'İl' : 'İdari Bölge'),
        hcKey: (p.shapeISO || p['hc-key'] || `${code || code3.toLowerCase()}-${idx}`).toLowerCase(),
        lat: Number(p.latitude) || trMeta?.lat || center.lat,
        lng: Number(p.longitude) || trMeta?.lng || center.lng,
        population: trMeta?.population || (p.population ? Number(p.population) : undefined),
        plateCode: trMeta?.plateCode || p.plate || p.shapeISO || p['postal-code'],
        region: trMeta?.region || p.region || p.subregion,
      },
    };
  });

  if (features.length > 0) {
    provinceGeoMemoryCache.set(cacheKey, features);
    await idbSet('prov-geo-v5-' + cacheKey, features);
  }
  return features;
}

const DB_NAME = 'terra-intel-3d-db';
const STORE_NAME = 'intel-cache';
const DB_VERSION = 2; // Cache şeması güncellendi
const CACHE_TTL_MS = 15 * 60 * 1000;
const LIVE_SOURCE_TTLS: Record<DataSourceHealth['id'], number> = {
  USGS: 60_000,
  EMSC: 90_000,
  GDELT: 5 * 60_000,
  EONET: 15 * 60_000,
  NWS: 10 * 60_000,
  GDACS: 6 * 60_000,
};

let dbPromise: Promise<IDBDatabase | null> | null = null;
let dbFactoryRef: IDBFactory | null = null;

export async function getCachedSourceHealth(): Promise<Record<DataSourceHealth['id'], string> | null> {
  const cached = await idbGet<Record<DataSourceHealth['id'], string>>('live-source-health');
  return cached?.payload || null;
}

interface CacheRecord<T> {
  key: string;
  savedAt: number;
  payload: T;
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) {
    return Promise.resolve(null);
  }
  if (dbFactoryRef !== window.indexedDB) {
    dbFactoryRef = window.indexedDB;
    dbPromise = null;
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        db.onclose = () => {
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });
  return dbPromise;
}

async function idbGet<T>(key: string): Promise<CacheRecord<T> | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as CacheRecord<T>) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet<T>(key: string, payload: T): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({ key, savedAt: Date.now(), payload } satisfies CacheRecord<T>);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

const EMERGENCY_PAYLOAD: WorldIntelPayload = {
  generatedAt: new Date().toISOString(),
  stats: {
    totalEvents: 0,
    gdeltCount: 0,
    usgsCount: 0,
    countriesCovered: 0,
  },
  events: [],
};

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (res.status === 429) {
      const retryAfter = res.headers?.get?.('Retry-After');
      throw new Error(
        retryAfter
          ? `İstek sınırı aşıldı (HTTP 429 · ${retryAfter}s sonra tekrar)`
          : 'İstek sınırı aşıldı (HTTP 429)'
      );
    }
    if (!res.ok) throw new Error(`Kaynak HTTP ${res.status} yanıtı verdi`);
    const payload: unknown = await res.json();
    if (!payload || typeof payload !== 'object') throw new Error('Kaynak JSON nesnesi döndürmedi');
    return payload as T;
  } catch (error) {
    if (controller.signal.aborted) throw new DOMException('İstek zaman aşımına uğradı', 'AbortError');
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
}

function describeFetchError(error: unknown): string {
  if (error instanceof DOMException && error.name === 'AbortError') return 'İstek zaman aşımına uğradı';
  if (error instanceof TypeError) return 'Ağ veya tarayıcı erişim hatası (CORS dahil)';
  if (error instanceof Error) return error.message.slice(0, 120);
  return 'İstek başarısız';
}

export function enrichCountryWithIntelligence(
  c: CountryIntel,
  liveEvents?: IntelEvent[]
): CountryIntel {
  const iso = (c.iso3 || '').toUpperCase();
  const portraitData = LEADER_PORTRAITS[iso];

  const enrichedHeadOfState = c.headOfState
    ? {
        ...c.headOfState,
        photoUrl: portraitData?.photoUrl || c.headOfState.photoUrl || null,
      }
    : null;

  const enrichedHeadOfGovernment = c.headOfGovernment
    ? {
        ...c.headOfGovernment,
        photoUrl: c.headOfGovernment.photoUrl || (c.headOfGovernment.name === c.headOfState?.name ? portraitData?.photoUrl : null),
      }
    : null;

  const baseRegions = getRegionsByCountry(iso);
  const dynamicRegions = liveEvents && liveEvents.length > 0
    ? updateRegionsWithLiveEvents(baseRegions, liveEvents)
    : baseRegions;

  return {
    ...c,
    headOfState: enrichedHeadOfState,
    headOfGovernment: enrichedHeadOfGovernment,
    provinces: getProvincesByCountry(iso),
    regions: dynamicRegions,
  };
}

export async function loadInitialData(): Promise<{
  intel: WorldIntelPayload;
  countries: CountryGeoCollection;
  fromCache: boolean;
}> {
  const [cachedIntel, cachedCountries] = await Promise.all([
    idbGet<WorldIntelPayload>('world-intel'),
    idbGet<CountryGeoCollection>('countries-geojson'),
  ]);

  const now = Date.now();
  const cachedResolution = resolveInitialData(
    null,
    null,
    null,
    cachedIntel?.payload || null,
    cachedCountries?.payload || null,
    EMERGENCY_PAYLOAD,
  );
  if (cachedResolution.intelFromCache
    && cachedResolution.intel.events.length > 0
    && cachedResolution.countries.features.length > 0) {
    // Önbellekten okurken de en güncel zenginleştirme kurallarını uygula
    const enrichedFeatures: CountryFeature[] = cachedResolution.countries.features.map((f) => ({
      ...f,
      properties: enrichCountryWithIntelligence(f.properties),
    }));

    return {
      intel: cachedResolution.intel,
      countries: {
        ...cachedResolution.countries,
        features: enrichedFeatures,
      },
      fromCache: cachedIntel ? now - cachedIntel.savedAt < CACHE_TTL_MS : false,
    };
  }

  const [worldIntelResult, fallbackIntelResult, countriesResult] = await Promise.allSettled([
    fetchJsonWithTimeout<WorldIntelPayload>('./data/world-intel.json', 8000),
    fetchJsonWithTimeout<WorldIntelPayload>('./data/fallback-intel.json', 5000),
    fetchJsonWithTimeout<CountryGeoCollection>('./data/countries.json', 10000),
  ]);
  const resolution = resolveInitialData(
    worldIntelResult.status === 'fulfilled' ? worldIntelResult.value : null,
    fallbackIntelResult.status === 'fulfilled' ? fallbackIntelResult.value : null,
    countriesResult.status === 'fulfilled' ? countriesResult.value : null,
    cachedIntel?.payload || null,
    cachedCountries?.payload || null,
    EMERGENCY_PAYLOAD,
  );
  const { intel: resolvedIntel, countries: baseCountries } = resolution;

  const enrichedFeatures: CountryFeature[] = baseCountries.features.map((f) => ({
    ...f,
    properties: enrichCountryWithIntelligence(f.properties),
  }));

  const resolvedCountries: CountryGeoCollection = {
    ...baseCountries,
    features: enrichedFeatures,
  };

  await Promise.all([
    idbSet('world-intel', resolvedIntel),
    resolvedCountries.features.length > 0
      ? idbSet('countries-geojson', resolvedCountries)
      : Promise.resolve(),
  ]);

  return {
    intel: resolvedIntel,
    countries: resolvedCountries,
    fromCache: resolution.intelFromCache && (cachedIntel ? now - cachedIntel.savedAt < CACHE_TTL_MS : false),
  };
}

export async function refreshLiveData(
  currentIntel: WorldIntelPayload,
  countries: CountryIntel[]
): Promise<{ intel: WorldIntelPayload; updatedUsgsCount: number; updatedEmscCount: number; updatedGdeltCount: number; updatedEonetCount: number; updatedNwsCount: number; updatedGdacsCount: number; sources: DataSourceHealth[] }> {
  const now = Date.now();
  const cachedSourceHealth = await idbGet<Record<DataSourceHealth['id'], string>>('live-source-health');
  const cachedTimes = { USGS: '', EMSC: '', GDELT: '', EONET: '', NWS: '', GDACS: '', ...cachedSourceHealth?.payload };
  const due: Record<DataSourceHealth['id'], boolean> = {
    USGS: !isSourceCacheFresh(cachedTimes.USGS, now, LIVE_SOURCE_TTLS.USGS),
    EMSC: !isSourceCacheFresh(cachedTimes.EMSC, now, LIVE_SOURCE_TTLS.EMSC),
    GDELT: !isSourceCacheFresh(cachedTimes.GDELT, now, LIVE_SOURCE_TTLS.GDELT),
    EONET: !isSourceCacheFresh(cachedTimes.EONET, now, LIVE_SOURCE_TTLS.EONET),
    NWS: !isSourceCacheFresh(cachedTimes.NWS, now, LIVE_SOURCE_TTLS.NWS),
    GDACS: !isSourceCacheFresh(cachedTimes.GDACS, now, LIVE_SOURCE_TTLS.GDACS),
  };
  const findNearestIso = (lat: number, lng: number): CountryIntel | null => {
    let best: CountryIntel | null = null;
    let bestDist = Infinity;
    for (const c of countries) {
      const d = (c.lat - lat) ** 2 + (c.lng - lng) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return bestDist < 180 ? best : null;
  };

  // Keep GDELT to one bounded request: its public endpoint can throttle bursts.
  const gdeltQuery = '(military OR airstrike OR missile OR ceasefire OR conflict OR election OR diplomacy OR sanctions OR trade OR economy OR cyberattack OR wildfire OR earthquake OR flood OR hurricane OR technology) sourcelang:eng';

  const [usgsRes, emscRes, gdeltRes, eonetRes, nwsRes, gdacsRes] = await Promise.allSettled([
    due.USGS ? fetchJsonWithTimeout<UsgsGeoJson>(
      'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson',
      8000
    ) : Promise.resolve(null),
    due.EMSC ? fetchJsonWithTimeout<EmscGeoJson>(
      'https://www.seismicportal.eu/fdsnws/event/1/query?format=json&minmagnitude=2.5&limit=60',
      8000
    ) : Promise.resolve(null),
    due.GDELT ? fetchJsonWithTimeout<GdeltDocResponse>(
      `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(gdeltQuery)}&mode=ArtList&maxrecords=50&timespan=24h&sort=DateDesc&format=json`,
      9000
    ) : Promise.resolve(null),
    due.EONET ? fetchJsonWithTimeout<EonetResponse>('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=100', 8000) : Promise.resolve(null),
    due.NWS ? fetchJsonWithTimeout<NwsAlertsResponse>('https://api.weather.gov/alerts/active?status=actual&message_type=alert,update', 9000) : Promise.resolve(null),
    due.GDACS ? fetchJsonWithTimeout<GdacsResponse>('https://www.gdacs.org/gdacsapi/api/events/geteventlist/events4app', 9000) : Promise.resolve(null),
  ]);

  const liveQuakes: IntelEvent[] = usgsRes.status === 'fulfilled' && Array.isArray(usgsRes.value?.features)
    ? usgsRes.value.features
        .slice(0, 60)
        .flatMap((feature) => {
          const mapped = mapUsgsFeatureToIntelEvent(feature, findNearestIso);
          return mapped ? [mapped] : [];
        })
    : [];

  const rawEmscQuakes: IntelEvent[] = emscRes.status === 'fulfilled' && Array.isArray(emscRes.value?.features)
    ? emscRes.value.features
        .slice(0, 60)
        .flatMap((feature) => {
          const mapped = mapEmscFeatureToIntelEvent(feature, findNearestIso);
          return mapped ? [mapped] : [];
        })
    : [];

  const referenceUsgsEvents = due.USGS && usgsRes.status === 'fulfilled'
    ? liveQuakes
    : currentIntel.events.filter((event) => event.provider === 'USGS');
  const liveEmscQuakes = deduplicateSeismicEvents(referenceUsgsEvents, rawEmscQuakes);

  const liveNews: IntelEvent[] = [];
  if (gdeltRes.status === 'fulfilled' && Array.isArray(gdeltRes.value?.articles)) {
    const seenArticleUrls = new Set<string>();
    for (const art of gdeltRes.value.articles) {
      if (!art?.url || seenArticleUrls.has(art.url)) continue;
      seenArticleUrls.add(art.url);
      if (liveNews.length >= 45) break;
      const mapped = mapGdeltArticleToIntelEvent(art, countries);
      if (mapped) liveNews.push(mapped);
    }
  }

  const liveDisasters: IntelEvent[] = [];
  if (eonetRes.status === 'fulfilled' && Array.isArray(eonetRes.value?.events)) {
    liveDisasters.push(...eonetRes.value.events.flatMap((event) => {
      const mapped = mapEonetEventToIntelEvent(event);
      return mapped ? [mapped] : [];
    }));
  }

  const liveNwsAlerts = nwsRes.status === 'fulfilled' && Array.isArray(nwsRes.value?.features)
    ? nwsRes.value.features.flatMap((feature) => {
        const event = mapNwsAlertToIntelEvent(feature);
        return event ? [event] : [];
      })
    : [];
  const liveGdacsEvents = gdacsRes.status === 'fulfilled' && gdacsRes.value?.type === 'FeatureCollection' && Array.isArray(gdacsRes.value.features)
    ? gdacsRes.value.features.flatMap((feature) => {
        const event = mapGdacsFeatureToIntelEvent(feature);
        return event ? [event] : [];
      })
    : [];

  if (!Object.values(due).some(Boolean)) {
    return {
      intel: currentIntel,
      updatedUsgsCount: 0,
      updatedEmscCount: 0,
      updatedGdeltCount: 0,
      updatedEonetCount: 0,
      updatedNwsCount: 0,
      updatedGdacsCount: 0,
      sources: ['USGS', 'EMSC', 'GDELT', 'EONET', 'NWS', 'GDACS'].map((id) => {
        const sourceId = id as DataSourceHealth['id'];
        return {
          id: sourceId,
          label: sourceId === 'USGS' ? 'USGS Depremler' : sourceId === 'EMSC' ? 'EMSC Depremler' : sourceId === 'GDELT' ? 'GDELT Haberler' : sourceId === 'EONET' ? 'NASA EONET Afetler' : sourceId === 'NWS' ? 'ABD NWS Hava Uyarıları' : 'GDACS Küresel Afetler',
          status: 'online',
          updatedAt: cachedTimes[sourceId] || null,
          eventCount: currentIntel.events.filter((event) => event.provider === sourceId).length,
          detail: sourceId === 'USGS' ? 'M2.5+ son gün akışı' : sourceId === 'EMSC' ? 'Avrupa-Akdeniz M2.5+ (CC BY 4.0)' : sourceId === 'GDELT' ? 'Küresel haber dizini' : sourceId === 'EONET' ? 'Açık doğal olay kataloğu' : sourceId === 'NWS' ? 'ABD resmi aktif hava uyarıları' : 'Küresel çoklu afet erken uyarısı',
        };
      }),
    };
  }

  const refreshedProviders = new Set<DataSourceHealth['id']>();
  if (due.USGS && usgsRes.status === 'fulfilled' && Array.isArray(usgsRes.value?.features)) refreshedProviders.add('USGS');
  if (due.EMSC && emscRes.status === 'fulfilled' && Array.isArray(emscRes.value?.features)) refreshedProviders.add('EMSC');
  if (due.GDELT && gdeltRes.status === 'fulfilled' && Array.isArray(gdeltRes.value?.articles)) refreshedProviders.add('GDELT');
  if (due.EONET && eonetRes.status === 'fulfilled' && Array.isArray(eonetRes.value?.events)) refreshedProviders.add('EONET');
  if (due.NWS && nwsRes.status === 'fulfilled' && Array.isArray(nwsRes.value?.features)) refreshedProviders.add('NWS');
  if (due.GDACS && gdacsRes.status === 'fulfilled' && gdacsRes.value?.type === 'FeatureCollection' && Array.isArray(gdacsRes.value.features)) refreshedProviders.add('GDACS');
  const mergedEvents = mergeEventsForRefreshedProviders(
    currentIntel.events,
    [...liveNews, ...liveQuakes, ...liveEmscQuakes, ...liveDisasters, ...liveNwsAlerts, ...liveGdacsEvents],
    refreshedProviders
  );

  const nextPayload: WorldIntelPayload = {
    generatedAt: new Date().toISOString(),
    stats: {
      totalEvents: mergedEvents.length,
      gdeltCount: mergedEvents.filter((e) => e.provider === 'GDELT').length,
      usgsCount: mergedEvents.filter((e) => e.provider === 'USGS').length,
      emscCount: mergedEvents.filter((e) => e.provider === 'EMSC').length,
      eonetCount: mergedEvents.filter((e) => e.provider === 'EONET').length,
      nwsCount: mergedEvents.filter((e) => e.provider === 'NWS').length,
      gdacsCount: mergedEvents.filter((e) => e.provider === 'GDACS').length,
      countriesCovered: new Set(mergedEvents.map((e) => e.countryIso3).filter(Boolean)).size,
    },
    events: mergedEvents,
  };

  await idbSet('world-intel', nextPayload);
  const checkedAt = new Date().toISOString();
  const sources: DataSourceHealth[] = [
    { id: 'USGS', label: 'USGS Depremler', status: !due.USGS ? 'online' : usgsRes.status === 'fulfilled' && Array.isArray(usgsRes.value?.features) ? 'online' : 'stale', updatedAt: due.USGS && usgsRes.status === 'fulfilled' && Array.isArray(usgsRes.value?.features) ? checkedAt : cachedTimes.USGS || null, eventCount: mergedEvents.filter((event) => event.provider === 'USGS').length, detail: due.USGS && !(usgsRes.status === 'fulfilled' && Array.isArray(usgsRes.value?.features)) ? `${usgsRes.status === 'rejected' ? describeFetchError(usgsRes.reason) : 'USGS yanıt biçimi beklenenden farklı'} · son bilinen kayıtlar korunuyor` : 'M2.5+ son gün akışı' },
    { id: 'EMSC', label: 'EMSC Depremler', status: !due.EMSC ? 'online' : emscRes.status === 'fulfilled' && Array.isArray(emscRes.value?.features) ? 'online' : 'stale', updatedAt: due.EMSC && emscRes.status === 'fulfilled' && Array.isArray(emscRes.value?.features) ? checkedAt : cachedTimes.EMSC || null, eventCount: mergedEvents.filter((event) => event.provider === 'EMSC').length, detail: due.EMSC && !(emscRes.status === 'fulfilled' && Array.isArray(emscRes.value?.features)) ? `${emscRes.status === 'rejected' ? describeFetchError(emscRes.reason) : 'EMSC yanıt biçimi beklenenden farklı'} · son bilinen kayıtlar korunuyor` : 'Avrupa-Akdeniz M2.5+ (CC BY 4.0)' },
    { id: 'GDELT', label: 'GDELT Haberler', status: !due.GDELT ? 'online' : gdeltRes.status === 'fulfilled' && Array.isArray(gdeltRes.value?.articles) ? 'online' : 'stale', updatedAt: due.GDELT && gdeltRes.status === 'fulfilled' && Array.isArray(gdeltRes.value?.articles) ? checkedAt : cachedTimes.GDELT || null, eventCount: mergedEvents.filter((event) => event.provider === 'GDELT').length, detail: due.GDELT && !(gdeltRes.status === 'fulfilled' && Array.isArray(gdeltRes.value?.articles)) ? `${gdeltRes.status === 'rejected' ? describeFetchError(gdeltRes.reason) : 'GDELT yanıt biçimi beklenenden farklı'} · son bilinen kayıtlar korunuyor` : 'Küresel haber dizini' },
    { id: 'EONET', label: 'NASA EONET Afetler', status: !due.EONET ? 'online' : eonetRes.status === 'fulfilled' && Array.isArray(eonetRes.value?.events) ? 'online' : 'stale', updatedAt: due.EONET && eonetRes.status === 'fulfilled' && Array.isArray(eonetRes.value?.events) ? checkedAt : cachedTimes.EONET || null, eventCount: mergedEvents.filter((event) => event.provider === 'EONET').length, detail: due.EONET && !(eonetRes.status === 'fulfilled' && Array.isArray(eonetRes.value?.events)) ? `${eonetRes.status === 'rejected' ? describeFetchError(eonetRes.reason) : 'NASA EONET yanıt biçimi beklenenden farklı'} · son bilinen kayıtlar korunuyor` : 'Açık doğal olay kataloğu' },
    { id: 'NWS', label: 'ABD NWS Hava Uyarıları', status: !due.NWS ? 'online' : nwsRes.status === 'fulfilled' && Array.isArray(nwsRes.value?.features) ? 'online' : 'stale', updatedAt: due.NWS && nwsRes.status === 'fulfilled' && Array.isArray(nwsRes.value?.features) ? checkedAt : cachedTimes.NWS || null, eventCount: mergedEvents.filter((event) => event.provider === 'NWS').length, detail: due.NWS && !(nwsRes.status === 'fulfilled' && Array.isArray(nwsRes.value?.features)) ? `${nwsRes.status === 'rejected' ? describeFetchError(nwsRes.reason) : 'NWS yanıt biçimi beklenenden farklı'} · son bilinen kayıtlar korunuyor` : 'ABD resmi aktif hava uyarıları' },
    { id: 'GDACS', label: 'GDACS Küresel Afetler', status: !due.GDACS ? 'online' : gdacsRes.status === 'fulfilled' && gdacsRes.value?.type === 'FeatureCollection' && Array.isArray(gdacsRes.value.features) ? 'online' : 'stale', updatedAt: due.GDACS && gdacsRes.status === 'fulfilled' && gdacsRes.value?.type === 'FeatureCollection' && Array.isArray(gdacsRes.value.features) ? checkedAt : cachedTimes.GDACS || null, eventCount: mergedEvents.filter((event) => event.provider === 'GDACS').length, detail: due.GDACS && !(gdacsRes.status === 'fulfilled' && gdacsRes.value?.type === 'FeatureCollection' && Array.isArray(gdacsRes.value.features)) ? `${gdacsRes.status === 'rejected' ? describeFetchError(gdacsRes.reason) : 'GDACS yanıt biçimi beklenenden farklı'} · son bilinen kayıtlar korunuyor` : 'Küresel çoklu afet erken uyarısı' },
  ];
  const nextTimes = { ...cachedTimes };
  for (const source of sources) {
    if (due[source.id] && source.updatedAt && source.status === 'online') nextTimes[source.id] = source.updatedAt;
  }
  await idbSet('live-source-health', nextTimes);
  return {
    intel: nextPayload,
    updatedUsgsCount: liveQuakes.length,
    updatedEmscCount: liveEmscQuakes.length,
    updatedGdeltCount: liveNews.length,
    updatedEonetCount: liveDisasters.length,
    updatedNwsCount: liveNwsAlerts.length,
    updatedGdacsCount: liveGdacsEvents.length,
    sources,
  };
}



