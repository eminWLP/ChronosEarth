export async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T> {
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

export function describeFetchError(error: unknown): string {
  if (error instanceof DOMException && error.name === 'AbortError') return 'İstek zaman aşımına uğradı';
  if (error instanceof TypeError) return 'Ağ veya tarayıcı erişim hatası (CORS dahil)';
  if (error instanceof Error) return error.message.slice(0, 120);
  return 'İstek başarısız';
}
