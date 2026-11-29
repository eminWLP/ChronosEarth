import { describe, it, expect, vi } from 'vitest'
import { getCachedOrFetch, memoryCache, clearMemoryCache } from '@/lib/api/cache'

describe('Memory Cache utility', () => {
  it('returns fresh data on first call and caches it within TTL', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 'ok', counter: 1 })

    const res1 = await getCachedOrFetch('test-key-1', 60, fetchMock)
    expect(res1).toEqual({ status: 'ok', counter: 1 })
    expect(fetchMock).toHaveBeenCalledTimes(1)

    // İkinci çağrıda önbellekten gelmeli
    const res2 = await getCachedOrFetch('test-key-1', 60, fetchMock)
    expect(res2).toEqual({ status: 'ok', counter: 1 })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('clears memory cache properly when clearMemoryCache is called', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ counter: 100 })
    await getCachedOrFetch('test-key-clear', 60, fetchMock)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    clearMemoryCache()

    await getCachedOrFetch('test-key-clear', 60, fetchMock)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('works seamlessly through memoryCache helper wrapper', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ val: 'alpha' })
    const res = await memoryCache.getOrFetch('mem-cache-test', 60, fetchMock)
    expect(res).toEqual({ val: 'alpha' })

    memoryCache.clear()
  })

  it('uses fallbackValue when fetch throws and no cache exists', async () => {
    const failingMock = vi.fn().mockRejectedValue(new Error('Network error'))
    const fallback = { fallback: true }

    const res = await getCachedOrFetch('failing-key', 60, failingMock, fallback)
    expect(res).toEqual(fallback)
  })
})
