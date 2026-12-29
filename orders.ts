import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderEvents, orderItems, orders, paymentMethods, products, reviews } from "@/db/schema";
import { computeShippingCents, getSettings } from "@/lib/settings";
import type { CartInput, PublicQuote, PublicQuoteLine } from "@/lib/types";
import { cartKey, effectivePriceCents } from "@/lib/utils";

export type QuoteLine = PublicQuoteLine & { aliexpressUrl: string | null; supplierCostCents: number | null };

/** Re-computes every price from the database — client-side prices are never trusted. */
export async function buildQuote(input: CartInput[]) {
  const settings = await getSettings();
  const items = input.slice(0, 50);
  const ids = [...new Set(items.map((i) => i.productId).filter((n) => Number.isInteger(n) && n > 0))];
  const rows = ids.length
    ? await db
        .select({
          id: products.id,
          slug: products.slug,
          name: products.name,
          images: products.images,
          options: products.options,
          priceCents: products.priceCents,
          salePriceCents: products.salePriceCents,
          availability: products.availability,
          active: products.active,
          aliexpressUrl: products.aliexpressUrl,
          supplierCostCents: products.supplierCostCents,
        })
        .from(products)
        .where(inArray(products.id, ids))
    : [];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const lines: QuoteLine[] = [];

  for (const it of items) {
    const qty = Math.min(20, Math.max(1, Math.floor(Number(it.quantity) || 1)));
    const opts = it.options && typeof it.options === "object" ? it.options : {};
    const p = byId.get(it.productId);
    if (!p || !p.active) {
      lines.push({
        key: cartKey(it.productId, opts),
        productId: it.productId,
        slug: p?.slug ?? "",
        name: p?.name ?? "Unavailable product",
        image: p?.images[0] ?? null,
        options: opts,
        unitPriceCents: 0,
        quantity: qty,
        lineTotalCents: 0,
        ok: false,
        issue: "This product is no longer available",
        aliexpressUrl: null,
        supplierCostCents: null,
      });
      continue;
    }
    const selected: Record<string, string> = {};
    let issue: string | undefined;
    for (const opt of p.options) {
      const v = opts[opt.name];
      if (!v || !opt.values.includes(v)) {
        issue = `Please select a valid ${opt.name.toLowerCase()}`;
        break;
      }
      selected[opt.name] = v;
    }
    if (!issue && p.availability === "out_of_stock") issue = "Out of stock";
    const unit = effectivePriceCents(p);
    lines.push({
      key: cartKey(p.id, opts),
      productId: p.id,
      slug: p.slug,
      name: p.name,
      image: p.images[0] ?? null,
      options: selected,
      unitPriceCents: unit,
      quantity: qty,
      lineTotalCents: unit * qty,
      ok: !issue,
      issue,
      aliexpressUrl: p.aliexpressUrl,
      supplierCostCents: p.supplierCostCents,
    });
  }

  const subtotalCents = lines.filter((l) => l.ok).reduce((s, l) => s + l.lineTotalCents, 0);
  const shippingCents = computeShippingCents(subtotalCents, settings);
  return { lines, subtotalCents, shippingCents, totalCents: subtotalCents + shippingCents, settings };
}

export function toPublicQuote(q: Awaited<ReturnType<typeof buildQuote>>): PublicQuote {
  return {
    lines: q.lines.map((l) => ({
      key: l.key,
      productId: l.productId,
      slug: l.slug,
      name: l.name,
      image: l.image,
      options: l.options,
      unitPriceCents: l.unitPriceCents,
      quantity: l.quantity,
      lineTotalCents: l.lineTotalCents,
      ok: l.ok,
      issue: l.issue,
    })),
    subtotalCents: q.subtotalCents,
    shippingCents: q.shippingCents,
    totalCents: q.totalCents,
    shippingFlatCents: q.settings.shippingFlatCents,
    freeShippingThresholdCents: q.settings.freeShippingThresholdCents,
  };
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** e.g. MYO-260512-K7Q2M */
export function generateOrderNumber(date = new Date()) {
  const y = String(date.getUTCFullYear()).slice(2);
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  let suffix = "";
  for (let i = 0; i < 5; i++) suffix += ALPHABET[randomInt(ALPHABET.length)];
  return `MYO-${y}${m}${d}-${suffix}`;
}

export function generateToken() {
  return randomBytes(24).toString("base64url");
}

export function isUniqueViolation(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } } | null;
  return err?.code === "23505" || err?.cause?.code === "23505";
}

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Loads an order for the customer view — requires the secret access token. */
export async function getOrderForCustomer(orderNumber: string, token: string | undefined) {
  if (!token || token.length < 16 || token.length > 100) return null;
  const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber.trim().toUpperCase())).limit(1);
  if (!order || !safeEqual(order.accessToken, token)) return null;
  const [items, events, methodRows, reviewed] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.id)),
    db
      .select()
      .from(orderEvents)
      .where(and(eq(orderEvents.orderId, order.id), eq(orderEvents.visibleToCustomer, true)))
      .orderBy(asc(orderEvents.createdAt)),
    db.select().from(paymentMethods).where(eq(paymentMethods.code, order.paymentMethod)).limit(1),
    db.select({ productId: reviews.productId }).from(reviews).where(eq(reviews.orderId, order.id)),
  ]);
  return { order, items, events, method: methodRows[0] ?? null, reviewedProductIds: reviewed.map((r) => r.productId) };
}
