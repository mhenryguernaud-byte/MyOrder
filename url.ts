import { headers } from "next/headers";

/** Public base URL used in e-mails (APP_URL env var, or the current request host). */
export async function getBaseUrl() {
  const env = process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/+$/, "");
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000").split(",")[0].trim();
  const forwarded = (h.get("x-forwarded-proto") ?? "").split(",")[0].trim();
  const proto = forwarded || (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}
