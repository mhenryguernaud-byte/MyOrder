export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function formatMoney(cents: number | null | undefined, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format((cents ?? 0) / 100);
}

/** Accepts "12.50", "12,50", "$1,299.00"… Returns integer cents or null when invalid/empty. */
export function parseMoneyToCents(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  let s = String(value).trim().replace(/[$\s]/g, "");
  if (!s) return null;
  if (s.includes(",") && !s.includes(".")) s = s.replace(",", ".");
  s = s.replace(/,/g, "");
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0 || n > 10_000_000) return null;
  return Math.round(n * 100);
}

export function centsToInput(cents: number | null | undefined) {
  return cents === null || cents === undefined ? "" : (cents / 100).toFixed(2);
}

export function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function effectivePriceCents(p: { priceCents: number; salePriceCents: number | null }) {
  return p.salePriceCents !== null && p.salePriceCents > 0 && p.salePriceCents < p.priceCents ? p.salePriceCents : p.priceCents;
}

export function discountPercent(p: { priceCents: number; salePriceCents: number | null }) {
  const eff = effectivePriceCents(p);
  return eff < p.priceCents ? Math.round((1 - eff / p.priceCents) * 100) : 0;
}

/** Stable key for a product + selected options (shared by the cart and the server quote). */
export function cartKey(productId: number, options: Record<string, string>) {
  const parts = Object.keys(options)
    .sort()
    .map((k) => `${k}=${options[k]}`);
  return `${productId}${parts.length ? ":" + parts.join("|") : ""}`;
}

export function optionsLabel(options: Record<string, string> | null | undefined) {
  if (!options) return "";
  return Object.entries(options)
    .map(([k, v]) => `${k}: ${v}`)
    .join(" · ");
}

export function formatDate(d: Date | string | null | undefined, locale: "en" | "fr" = "en", withTime = true) {
  if (!d) return "—";
  return new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-US", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" as const } : {}),
    timeZone: locale === "fr" ? "America/Port-au-Prince" : "America/New_York",
  }).format(new Date(d));
}

export function isHttpUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function trackingHref(o: { trackingUrl: string | null; trackingNumber: string | null }) {
  if (o.trackingUrl) return o.trackingUrl;
  if (o.trackingNumber) return `https://t.17track.net/en#nums=${encodeURIComponent(o.trackingNumber)}`;
  return null;
}

export function firstName(fullName: string) {
  return fullName.trim().split(/\s+/)[0] || fullName;
}
