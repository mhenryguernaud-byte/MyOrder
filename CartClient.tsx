"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import type { PublicQuote } from "@/lib/types";
import { formatMoney, optionsLabel } from "@/lib/utils";

export function CartClient() {
  const { items, ready, count, setQuantity, remove } = useCart();
  const [quote, setQuote] = useState<PublicQuote | null>(null);

  const payload = useMemo(() => items.map((i) => ({ productId: i.productId, options: i.options, quantity: i.quantity })), [items]);

  useEffect(() => {
    if (!ready || payload.length === 0) return;
    let cancelled = false;
    const t = setTimeout(() => {
      fetch("/api/cart/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: payload }) })
        .then((r) => (r.ok ? (r.json() as Promise<PublicQuote>) : null))
        .then((q) => {
          if (!cancelled && q) setQuote(q);
        })
        .catch(() => {});
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [payload, ready]);

  if (!ready) {
    return (
      <div className="container-x py-14">
        <div className="h-72 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-x py-24 text-center">
        <p className="text-5xl">🛍️</p>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">Your cart is empty</h1>
        <p className="mt-2 text-slate-600">Discover our best-sellers and find something you&apos;ll love.</p>
        <Link href="/shop" className="btn-primary mt-8">
          Start shopping
        </Link>
      </div>
    );
  }

  const fresh = quote && quote.lines.length === items.length ? quote : null;
  const lineFor = (key: string) => fresh?.lines.find((l) => l.key === key);
  const subtotal = fresh?.subtotalCents ?? items.reduce((s, i) => s + i.priceCents * i.quantity, 0);
  const threshold = fresh?.freeShippingThresholdCents ?? null;
  const remaining = threshold !== null ? Math.max(0, threshold - subtotal) : null;
  const hasIssues = fresh?.lines.some((l) => !l.ok) ?? false;

  return (
    <div className="container-x py-10 sm:py-14">
      <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Your cart</h1>
      <p className="mt-2 text-slate-600">
        {count} item{count > 1 ? "s" : ""}
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <ul className="space-y-4">
          {items.map((item) => {
            const line = lineFor(item.key);
            const unit = line?.ok ? line.unitPriceCents : item.priceCents;
            const opts = optionsLabel(item.options);
            return (
              <li key={item.key} className="card flex gap-4 p-4 sm:p-5">
                <Link href={`/product/${item.slug}`} className="shrink-0">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="h-24 w-24 rounded-xl object-cover sm:h-28 sm:w-28" />
                  ) : (
                    <div className="h-24 w-24 rounded-xl bg-mist sm:h-28 sm:w-28" />
                  )}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/product/${item.slug}`} className="font-semibold text-ink hover:text-coral">
                        {item.name}
                      </Link>
                      {opts && <p className="mt-0.5 text-sm text-slate-500">{opts}</p>}
                      <p className="mt-1 text-sm text-slate-600">{formatMoney(unit)} each</p>
                    </div>
                    <p className="font-bold whitespace-nowrap text-ink">{formatMoney(unit * item.quantity)}</p>
                  </div>
                  {line && !line.ok && (
                    <p className="mt-2 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700">{line.issue} — please remove this item to continue.</p>
                  )}
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="inline-flex items-center rounded-full border border-slate-300">
                      <button type="button" onClick={() => setQuantity(item.key, item.quantity - 1)} className="h-9 w-9 text-ink" aria-label="Decrease quantity">
                        −
                      </button>
                      <span className="w-7 text-center text-sm font-semibold">{item.quantity}</span>
                      <button type="button" onClick={() => setQuantity(item.key, item.quantity + 1)} className="h-9 w-9 text-ink" aria-label="Increase quantity">
                        +
                      </button>
                    </div>
                    <button type="button" onClick={() => remove(item.key)} className="text-sm font-medium text-slate-500 hover:text-red-600">
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="card h-fit p-6 lg:sticky lg:top-40">
          <h2 className="text-lg font-bold text-ink">Order summary</h2>
          {remaining !== null && threshold !== null && (
            <div className="mt-4 rounded-xl bg-sand p-3 text-sm">
              {remaining > 0 ? (
                <p>
                  Add <b>{formatMoney(remaining)}</b> more for <b>free shipping</b>
                </p>
              ) : (
                <p className="font-semibold text-emerald-700">🎉 You&apos;ve unlocked free shipping!</p>
              )}
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                <div className="h-full rounded-full bg-coral transition-all" style={{ width: `${Math.min(100, (subtotal / threshold) * 100)}%` }} />
              </div>
            </div>
          )}
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Subtotal</dt>
              <dd className="font-medium">{formatMoney(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Shipping</dt>
              <dd className="font-medium">{fresh ? (fresh.shippingCents === 0 ? "Free" : formatMoney(fresh.shippingCents)) : "Calculating…"}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-ink">
              <dt>Total (USD)</dt>
              <dd>{fresh ? formatMoney(fresh.totalCents) : "…"}</dd>
            </div>
          </dl>
          <Link
            href="/checkout"
            aria-disabled={hasIssues}
            className={`btn-primary mt-6 w-full py-3.5 text-base ${hasIssues ? "pointer-events-none opacity-50" : ""}`}
          >
            Proceed to checkout
          </Link>
          <Link href="/shop" className="btn-outline mt-3 w-full">
            Continue shopping
          </Link>
          <p className="mt-5 text-xs leading-relaxed text-slate-500">
            🔒 No payment is taken on this website. After placing your order you&apos;ll receive secure payment instructions (Visa, Mastercard, USDT, Bitcoin or Ethereum).
          </p>
        </aside>
      </div>
    </div>
  );
}
