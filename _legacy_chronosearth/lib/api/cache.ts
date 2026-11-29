interface CacheEntry<T> {
  data: T
  timestamp: number
  expiresAt: number
}

const memoryStore = new Map<string, CacheEntry<unknown>>()

/**
 * Basit ve performanslı bellek içi TTL önbellek yöneticisi
 */
export async function getCachedOrFetch<T>(
  key: string,
  ttlSeconds: number,
  fetchFn: () => Promise<T>,
  fallbackValue?: T
): Promise<T> {
  const now = Date.now()
  const existing = memoryStore.get(key) as CacheEntry<T> | undefined

  if (existing && existing.expiresAt > now) {
    return existing.data
  }

  try {
    const data = await fetchFn()
    memoryStore.set(key, {
      data,
      timestamp: now,
      expiresAt: now + ttlSeconds * 1000,
    })
    return data
  } catch (error) {
    console.error(`[Cache] Fetch failed for key: ${key}. Attempting fallback.`, error)
    if (existing) {
      // Önceki bayat veriyi sun
      return existing.data
    }
    if (fallbackValue !== undefined) {
      return fallbackValue
    }
    throw error
  }
}

export function clearMemoryCache(): void {
  memoryStore.clear()
}

/**
 * Geriye dönük uyumluluk ve takma ad (alias)
 */
export const fetchWithCache = getCachedOrFetch

export const memoryCache = {
  getOrFetch: <T>(key: string, ttlSeconds: number, fetchFn: () => Promise<T>, fallback?: T) =>
    getCachedOrFetch<T>(key, ttlSeconds, fetchFn, fallback),
  clear: clearMemoryCache,
}

