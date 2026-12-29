import { headers } from "next/headers";

type Bucket = { count: number; reset: number };
const g = globalThis as typeof globalThis & { __myoderRate?: Map<string, Bucket> };
const buckets: Map<string, Bucket> = g.__myoderRate ?? (g.__myoderRate = new Map());

/** Returns false when the limit is reached for the current window (and counts the hit otherwise). */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset <= now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (b.count >= limit) return false;
  b.count += 1;
  return true;
}

export function isLimited(key: string, limit: number) {
  const b = buckets.get(key);
  return Boolean(b && b.reset > Date.now() && b.count >= limit);
}

export function hit(key: string, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset <= now) buckets.set(key, { count: 1, reset: now + windowMs });
  else b.count += 1;
}

export function resetLimit(key: string) {
  buckets.delete(key);
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
