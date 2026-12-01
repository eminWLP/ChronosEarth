import { idbGet, idbSet } from './idbCache';

export interface GeoResourceStore<T> {
  memoryCache: Map<string, T[]>;
  inFlight: Map<string, Promise<T[]>>;
}

export function createGeoResourceStore<T>(): GeoResourceStore<T> {
  return {
    memoryCache: new Map<string, T[]>(),
    inFlight: new Map<string, Promise<T[]>>(),
  };
}

export interface LoadCachedGeoOptions<T> {
  store: GeoResourceStore<T>;
  cacheKey: string;
  idbKey: string;
  ttlMs: number;
  forceRefresh?: boolean;
  validateItem: (item: T) => boolean;
  fetchItems: () => Promise<T[]>;
}

/**
 * Coğrafi poligon kaynakları için ortak bellek önbelleği, tek uçuş kilidi,
 * IndexedDB TTL doğrulaması ve ağ hatasında bayat önbelleğe güvenli geri dönüş sağlar.
 */
export async function loadCachedGeoResource<T>(opts: LoadCachedGeoOptions<T>): Promise<T[]> {
  const { store, cacheKey, idbKey, ttlMs, forceRefresh = false, validateItem, fetchItems } = opts;

  if (!forceRefresh && store.memoryCache.has(cacheKey)) {
    return store.memoryCache.get(cacheKey)!;
  }

  const existing = !forceRefresh ? store.inFlight.get(cacheKey) : undefined;
  if (existing) {
    return existing;
  }

  const task = (async () => {
    const cached = await idbGet<T[]>(idbKey);
    const hasValidCached = Boolean(
      cached &&
      Array.isArray(cached.payload) &&
      cached.payload.length > 0 &&
      cached.payload.every(validateItem)
    );
    const isFreshCached =
      hasValidCached && cached !== null && Date.now() - cached.savedAt < ttlMs;

    if (!forceRefresh && isFreshCached && cached) {
      store.memoryCache.set(cacheKey, cached.payload);
      return cached.payload;
    }

    try {
      const freshItems = await fetchItems();
      if (freshItems.length > 0) {
        store.memoryCache.set(cacheKey, freshItems);
        await idbSet(idbKey, freshItems);
        return freshItems;
      }
    } catch (err) {
      console.debug('Coğrafi kaynak yüklenemedi, önbellek kontrol ediliyor:', idbKey, err);
    }

    if (hasValidCached && cached) {
      store.memoryCache.set(cacheKey, cached.payload);
      return cached.payload;
    }
    return [];
  })().finally(() => {
    store.inFlight.delete(cacheKey);
  });

  store.inFlight.set(cacheKey, task);
  return task;
}
