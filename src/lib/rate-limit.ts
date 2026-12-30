type Bucket = { count: number; resetAt: number };

const globalForRateLimit = globalThis as unknown as { panelRateLimits?: Map<string, Bucket> };
const buckets = globalForRateLimit.panelRateLimits ?? new Map<string, Bucket>();
globalForRateLimit.panelRateLimits = buckets;

/** Small process-local limiter for expensive/personal endpoints. Use a distributed limiter at the edge at scale. */
export function allowRequest(key: string, limit: number, windowMs = 60_000): boolean {
  if (buckets.size > 1000) cleanupRateLimits();
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

export function cleanupRateLimits(): void {
  const now = Date.now();
  for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
}
