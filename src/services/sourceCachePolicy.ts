export function isSourceCacheFresh(
  lastCheckedAt: string | undefined,
  now: number,
  ttlMs: number
): boolean {
  if (!lastCheckedAt || !Number.isFinite(now) || !Number.isFinite(ttlMs) || ttlMs <= 0) return false;
  const checkedAt = Date.parse(lastCheckedAt);
  return Number.isFinite(checkedAt) && checkedAt <= now && now - checkedAt < ttlMs;
}

export function normalizeSourceTimestamp(value: string | null | undefined): string | null {
  if (!value) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}
