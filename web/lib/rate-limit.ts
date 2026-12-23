/**
 * Small in-memory sliding-window rate limiter. Good for one server process
 * (PM2 single instance / one EC2 box). For several instances, swap the Map for
 * Redis with the same interface.
 */

const buckets = new Map<string, number[]>();
let lastSweep = Date.now();

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, hits] of buckets) {
    const fresh = hits.filter((t) => now - t < 24 * 3_600_000);
    if (fresh.length) buckets.set(key, fresh);
    else buckets.delete(key);
  }
}

export interface RateResult {
  ok: boolean;
  /** Seconds until the next attempt is allowed (0 when ok). */
  retryAfter: number;
}

/** Records a hit for `key` and says whether it is within `limit` per `windowMs`. */
export function rateLimit(key: string, limit: number, windowMs: number): RateResult {
  const now = Date.now();
  sweep(now);
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - hits[0])) / 1000) };
  }
  hits.push(now);
  buckets.set(key, hits);
  return { ok: true, retryAfter: 0 };
}

/** Forget a key (e.g. after a successful login). */
export function resetRateLimit(key: string) {
  buckets.delete(key);
}

/** Client IP from proxy headers (nginx/Caddy set X-Forwarded-For), falling back to "unknown". */
export function clientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return (headers.get("x-real-ip") ?? "unknown").slice(0, 64);
}
