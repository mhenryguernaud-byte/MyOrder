import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { storeSettings } from "@/db/schema";
import { ensureSeeded } from "@/lib/seed";
import { formatMoney } from "@/lib/utils";

export type StoreSettings = typeof storeSettings.$inferSelect;

export const getSettings = cache(async (): Promise<StoreSettings> => {
  await ensureSeeded();
  const [row] = await db.select().from(storeSettings).where(eq(storeSettings.id, 1)).limit(1);
  if (!row) throw new Error("Store settings are missing");
  return row;
});

export function computeShippingCents(
  subtotalCents: number,
  s: Pick<StoreSettings, "shippingFlatCents" | "freeShippingThresholdCents">,
) {
  if (subtotalCents <= 0) return 0;
  if (s.freeShippingThresholdCents !== null && subtotalCents >= s.freeShippingThresholdCents) return 0;
  return s.shippingFlatCents;
}

export function shippingSummary(s: Pick<StoreSettings, "shippingFlatCents" | "freeShippingThresholdCents">) {
  if (s.shippingFlatCents === 0) return "Free shipping on every order";
  if (s.freeShippingThresholdCents !== null) {
    return `Free shipping on orders over ${formatMoney(s.freeShippingThresholdCents)} — otherwise ${formatMoney(s.shippingFlatCents)}`;
  }
  return `Flat-rate shipping: ${formatMoney(s.shippingFlatCents)} per order`;
}
