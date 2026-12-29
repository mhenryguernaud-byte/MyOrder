"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { Stars } from "@/components/store/ui";
import { AVAILABILITY, COLOR_SWATCHES } from "@/lib/constants";
import type { ProductOption } from "@/lib/types";
import { discountPercent, effectivePriceCents, formatMoney } from "@/lib/utils";

export type ProductDetailData = {
  id: number;
  slug: string;
  name: string;
  shortDescription: string;
  priceCents: number;
  salePriceCents: number | null;
  images: string[];
  options: ProductOption[];
  availability: string;
  categoryName: string | null;
  categorySlug: string | null;
};

export function ProductDetail({
  product,
  rating,
  shippingNote,
}: {
  product: ProductDetailData;
  rating: { avg: number; count: number } | null;
  shippingNote: string;
}) {
  const { add } = useCart();
  const router = useRouter();
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState<Record<string, string>>(() =>
    Object.fromEntries(product.options.filter((o) => o.values.length === 1).map((o) => [o.name, o.values[0]])),
  );
  const [qty, setQty] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const price = effectivePriceCents(product);
  const off = discountPercent(product);
  const soldOut = product.availability === "out_of_stock";
  const avail = AVAILABILITY[product.availability] ?? AVAILABILITY.in_stock;
  const images = product.images;

  function addToCart(buyNow: boolean) {
    if (soldOut) return;
    const missing = product.options.find((o) => !selected[o.name]);
    if (missing) {
      setError(`Please select a ${missing.name.toLowerCase()}.`);
      return;
    }
    setError(null);
    add({ productId: product.id, slug: product.slug, name: product.name, image: images[0] ?? null, priceCents: price, options: selected }, qty);
    if (buyNow) router.push("/checkout");
  }

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
      <div>
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
          {images[active] ? (
            <img src={images[active]} alt={product.name} className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center text-slate-400">No image</div>
          )}
          {off > 0 && <span className="absolute top-4 left-4 rounded-full bg-coral px-3 py-1 text-sm font-bold text-white">-{off}%</span>}
        </div>
        {images.length > 1 && (
          <div className="mt-4 grid grid-cols-5 gap-3">
            {images.map((src, i) => (
              <button
                key={src + i}
                type="button"
                onClick={() => setActive(i)}
                className={`aspect-square overflow-hidden rounded-xl bg-white ring-2 transition ${i === active ? "ring-coral" : "ring-transparent hover:ring-slate-300"}`}
                aria-label={`View image ${i + 1}`}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        {product.categoryName && product.categorySlug && (
          <Link href={`/shop?category=${product.categorySlug}`} className="text-sm font-semibold uppercase tracking-wider text-coral">
            {product.categoryName}
          </Link>
        )}
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{product.name}</h1>
        {rating && rating.count > 0 && (
          <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-slate-600 hover:text-ink">
            <Stars value={rating.avg} /> {rating.avg.toFixed(1)} · {rating.count} review{rating.count > 1 ? "s" : ""}
          </a>
        )}
        <div className="mt-5 flex flex-wrap items-baseline gap-3">
          <span className="text-3xl font-bold text-ink">{formatMoney(price)}</span>
          {off > 0 && (
            <>
              <span className="text-lg text-slate-400 line-through">{formatMoney(product.priceCents)}</span>
              <span className="rounded-full bg-coral/10 px-2.5 py-1 text-xs font-bold text-coral">Save {formatMoney(product.priceCents - price)}</span>
            </>
          )}
        </div>
        <p className="mt-4 leading-relaxed text-slate-600">{product.shortDescription}</p>
        <p className={`mt-4 text-sm font-semibold ${avail.tone}`}>● {avail.en}</p>

        {product.options.map((opt) => {
          const isColor = /colou?r/i.test(opt.name);
          return (
            <div key={opt.name} className="mt-6">
              <p className="text-sm font-semibold text-ink">
                {opt.name}: <span className="font-normal text-slate-600">{selected[opt.name] ?? "Select"}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {opt.values.map((v) => {
                  const on = selected[opt.name] === v;
                  const swatch = isColor ? COLOR_SWATCHES[v.toLowerCase()] : undefined;
                  return (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setSelected((s) => ({ ...s, [opt.name]: v }));
                        setError(null);
                      }}
                      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${on ? "border-ink bg-ink text-white" : "border-slate-300 bg-white text-ink hover:border-ink"}`}
                    >
                      {swatch && <span className="h-4 w-4 rounded-full ring-1 ring-black/15" style={{ backgroundColor: swatch }} />}
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-full border border-slate-300 bg-white">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="h-12 w-12 text-lg text-ink" aria-label="Decrease quantity">
              −
            </button>
            <span className="w-8 text-center font-semibold" aria-live="polite">
              {qty}
            </span>
            <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} className="h-12 w-12 text-lg text-ink" aria-label="Increase quantity">
              +
            </button>
          </div>
          <button type="button" onClick={() => addToCart(false)} disabled={soldOut} className="btn-primary h-12 flex-1 text-base">
            {soldOut ? "Out of stock" : "Add to cart"}
          </button>
        </div>
        <button type="button" onClick={() => addToCart(true)} disabled={soldOut} className="btn-dark mt-3 h-12 w-full text-base">
          Buy now
        </button>
        {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}

        <ul className="mt-8 space-y-3 rounded-2xl bg-white p-5 text-sm text-slate-600 ring-1 ring-slate-200">
          <li>🚚 {shippingNote}</li>
          <li>🔒 No payment is taken on this site — you pay securely after we review your order</li>
          <li>💳 Pay with Visa, Mastercard, USDT, Bitcoin or Ethereum</li>
          <li>📦 Tracking number emailed as soon as your order ships</li>
        </ul>
      </div>
    </div>
  );
}
