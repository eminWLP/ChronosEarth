import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getCachedSourceHealth,
  loadInitialData,
  refreshLiveData,
} from '../services/dataService';
import type {
  CountryFeature,
  CountryIntel,
  DataSourceHealth,
  WorldIntelPayload,
} from '../types/intel';

const INITIAL_SOURCE_HEALTH: DataSourceHealth[] = [
  { id: 'USGS', label: 'USGS Depremler', status: 'loading', updatedAt: null, eventCount: 0, detail: 'M2.5+ son gün akışı' },
  { id: 'EMSC', label: 'EMSC Depremler', status: 'loading', updatedAt: null, eventCount: 0, detail: 'Avrupa-Akdeniz M2.5+ (CC BY 4.0)' },
  { id: 'GDELT', label: 'GDELT Haberler', status: 'loading', updatedAt: null, eventCount: 0, detail: 'Küresel haber dizini' },
  { id: 'EONET', label: 'NASA EONET Afetler', status: 'loading', updatedAt: null, eventCount: 0, detail: 'Açık doğal olay kataloğu' },
  { id: 'NWS', label: 'ABD NWS Hava Uyarıları', status: 'loading', updatedAt: null, eventCount: 0, detail: 'ABD resmi aktif hava uyarıları' },
  { id: 'GDACS', label: 'GDACS Küresel Afetler', status: 'loading', updatedAt: null, eventCount: 0, detail: 'Küresel çoklu afet erken uyarısı' },
  { id: 'SWPC', label: 'NOAA SWPC Uzay Havası', status: 'loading', updatedAt: null, eventCount: 0, detail: 'Resmi uzay hava durumu uyarıları' },
  { id: 'WIKIMEDIA', label: 'Wikimedia Güncel Olaylar', status: 'loading', updatedAt: null, eventCount: 0, detail: 'Wikipedia güncel olay özetleri (CC BY-SA 4.0)' },
];

/** Başlangıç verisi, IndexedDB önbelleği ve canlı sağlayıcı yenileme döngüsünü yönetir. */
export function useWorldIntelData(countriesOverride?: CountryIntel[]) {
  const [intelPayload, setIntelPayload] = useState<WorldIntelPayload>({
    generatedAt: new Date().toISOString(),
    stats: { totalEvents: 0, gdeltCount: 0, usgsCount: 0, nwsCount: 0, gdacsCount: 0, countriesCovered: 0 },
    events: [],
  });
  const [countryFeatures, setCountryFeatures] = useState<CountryFeature[]>([]);
  const countriesList = useMemo(
    () => countriesOverride ?? countryFeatures.map((f) => f.properties),
    [countriesOverride, countryFeatures]
  );
  const [initialDataReady, setInitialDataReady] = useState(false);
  const [loadedFromCache, setLoadedFromCache] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [sourceHealth, setSourceHealth] = useState<DataSourceHealth[]>(INITIAL_SOURCE_HEALTH);
  const [lastLiveCheckAt, setLastLiveCheckAt] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const refreshInFlightRef = useRef(false);
  const bannerTimerRef = useRef<number | null>(null);
  const visibilityTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);
  const intelPayloadRef = useRef(intelPayload);
  intelPayloadRef.current = intelPayload;
  const refreshRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
      if (visibilityTimerRef.current !== null) window.clearTimeout(visibilityTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([loadInitialData(), getCachedSourceHealth()])
      .then(([{ intel, countries, fromCache }, cachedSources]) => {
        if (!active) return;
        setIntelPayload(intel);
        setCountryFeatures(countries.features);
        setLoadedFromCache(fromCache);
        if (cachedSources) {
          setSourceHealth((current) =>
            current.map((source) => ({
              ...source,
              status: 'stale',
              updatedAt: cachedSources[source.id] || null,
              eventCount: intel.events.filter((event) => event.provider === source.id).length,
              detail: 'Son kontrol zamanı yüklendi; yeni kontrol bekleniyor',
            }))
          );
        }
        const latestCheck =
          Object.values(cachedSources || {})
            .filter((timestamp) => Number.isFinite(Date.parse(timestamp)))
            .sort((left, right) => Date.parse(right) - Date.parse(left))[0] || null;
        setLastLiveCheckAt(latestCheck);
        if (fromCache) {
          setSourceHealth((current) =>
            current.map((source) => ({
              ...source,
              status: 'stale',
              eventCount: intel.events.filter((event) => event.provider === source.id).length,
              detail: 'Önbellekteki son olaylar gösteriliyor; canlı güncelleme bekleniyor',
            }))
          );
        }
        setInitialDataReady(true);
      })
      .catch((err) => {
        console.warn('Başlangıç verisi yüklenemedi:', err);
        if (active) setInitialDataReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const showBanner = useCallback((message: string, durationMs = 4000) => {
    if (!isMountedRef.current) return;
    setStatusBanner(message);
    if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) setStatusBanner(null);
    }, durationMs);
  }, []);

  const handleRefreshLive = useCallback(async () => {
    if (refreshInFlightRef.current || document.visibilityState === 'hidden') return;
    refreshInFlightRef.current = true;
    setIsRefreshing(true);
    try {
      const refreshed = await refreshLiveData(intelPayloadRef.current, countriesList);
      if (!isMountedRef.current) return;
      setSourceHealth(refreshed.sources);
      setIntelPayload(refreshed.intel);
      setLoadedFromCache(false);
      const successfulCheckTimes = refreshed.sources
        .filter((source) => source.status === 'online' && source.updatedAt)
        .map((source) => source.updatedAt as string)
        .filter((timestamp) => Number.isFinite(Date.parse(timestamp)));
      if (successfulCheckTimes.length > 0) {
        setLastLiveCheckAt(
          successfulCheckTimes.sort((left, right) => Date.parse(right) - Date.parse(left))[0]
        );
      }
      const hasAnyNew =
        refreshed.updatedUsgsCount > 0 ||
        refreshed.updatedEmscCount > 0 ||
        refreshed.updatedGdeltCount > 0 ||
        refreshed.updatedEonetCount > 0 ||
        refreshed.updatedNwsCount > 0 ||
        refreshed.updatedGdacsCount > 0 ||
        (refreshed.updatedSwpcCount ?? 0) > 0 ||
        (refreshed.updatedWikimediaCount ?? 0) > 0;
      showBanner(
        hasAnyNew
          ? `Canlı akış güncellendi: ${refreshed.updatedUsgsCount} USGS, ${refreshed.updatedEmscCount} EMSC deprem, ${refreshed.updatedGdeltCount} GDELT haber, ${refreshed.updatedEonetCount} NASA EONET, ${refreshed.updatedNwsCount} ABD NWS, ${refreshed.updatedGdacsCount} GDACS, ${refreshed.updatedSwpcCount ?? 0} SWPC, ${refreshed.updatedWikimediaCount ?? 0} Wikimedia.`
          : 'Kaynaklar kontrol edildi; yeni kayıt bulunmadı veya son bilinen veriler korunuyor.',
        4000
      );
    } catch {
      if (!isMountedRef.current) return;
      setSourceHealth((current) =>
        current.map((source) => ({
          ...source,
          status: 'stale',
          detail: 'İstek başarısız; son bilinen veriler korunuyor',
        }))
      );
      showBanner('Canlı kaynaklara ulaşılamadı; mevcut olaylar ve önbellek korunuyor.', 5000);
    } finally {
      refreshInFlightRef.current = false;
      if (isMountedRef.current) setIsRefreshing(false);
    }
  }, [countriesList, showBanner]);

  useEffect(() => {
    refreshRef.current = handleRefreshLive;
  }, [handleRefreshLive]);

  // Kaynak TTL'leri hangi akışın isteneceğini belirler; dakikalık döngü taze kaynakları tekrar çekmez.
  useEffect(() => {
    if (!initialDataReady) return;
    const initialTimer = window.setTimeout(() => {
      void refreshRef.current();
    }, 1500);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refreshRef.current();
    }, 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        if (visibilityTimerRef.current !== null) window.clearTimeout(visibilityTimerRef.current);
        visibilityTimerRef.current = window.setTimeout(() => {
          visibilityTimerRef.current = null;
          void refreshRef.current();
        }, 1000);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(timer);
      if (visibilityTimerRef.current !== null) {
        window.clearTimeout(visibilityTimerRef.current);
        visibilityTimerRef.current = null;
      }
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [initialDataReady]);

  return {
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
  };
}
