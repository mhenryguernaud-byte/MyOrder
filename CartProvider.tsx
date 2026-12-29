"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { cartKey } from "@/lib/utils";

export type CartItem = {
  key: string;
  productId: number;
  slug: string;
  name: string;
  image: string | null;
  priceCents: number;
  options: Record<string, string>;
  quantity: number;
};
export type AddToCartInput = Omit<CartItem, "key" | "quantity">;

type CartContextValue = {
  items: CartItem[];
  ready: boolean;
  count: number;
  subtotalCents: number;
  add: (item: AddToCartInput, qty?: number) => void;
  setQuantity: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

const STORAGE_KEY = "myoder_cart_v1";
const MAX_QTY = 20;
const CartContext = createContext<CartContextValue | null>(null);

function sanitize(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  const out: CartItem[] = [];
  for (const r of raw.slice(0, 50)) {
    if (!r || typeof r !== "object") continue;
    const i = r as Partial<CartItem>;
    if (typeof i.productId !== "number" || typeof i.name !== "string" || typeof i.priceCents !== "number") continue;
    const options = i.options && typeof i.options === "object" ? i.options : {};
    out.push({
      key: cartKey(i.productId, options),
      productId: i.productId,
      slug: typeof i.slug === "string" ? i.slug : "",
      name: i.name,
      image: typeof i.image === "string" ? i.image : null,
      priceCents: i.priceCents,
      options,
      quantity: Math.min(MAX_QTY, Math.max(1, Math.floor(Number(i.quantity) || 1))),
    });
  }
  return out;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<{ id: number; name: string; image: string | null } | null>(null);

  // Load the saved cart (persists across pages and visits) and sync between tabs.
  useEffect(() => {
    try {
      setItems(sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")));
    } catch {
      setItems([]);
    }
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      try {
        setItems(sanitize(JSON.parse(e.newValue ?? "[]")));
      } catch {
        setItems([]);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable */
    }
  }, [items, ready]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const add = useCallback((item: AddToCartInput, qty = 1) => {
    const key = cartKey(item.productId, item.options);
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, ...item, key, quantity: Math.min(MAX_QTY, i.quantity + qty) } : i));
      }
      return [...prev, { ...item, key, quantity: Math.min(MAX_QTY, Math.max(1, qty)) }];
    });
    setToast({ id: Date.now(), name: item.name, image: item.image });
  }, []);

  const setQuantity = useCallback((key: string, qty: number) => {
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantity: Math.min(MAX_QTY, Math.max(1, Math.floor(qty) || 1)) } : i)));
  }, []);

  const remove = useCallback((key: string) => setItems((prev) => prev.filter((i) => i.key !== key)), []);

  const clear = useCallback(() => {
    setItems([]);
    try {
      localStorage.setItem(STORAGE_KEY, "[]");
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      ready,
      count: items.reduce((s, i) => s + i.quantity, 0),
      subtotalCents: items.reduce((s, i) => s + i.priceCents * i.quantity, 0),
      add,
      setQuantity,
      remove,
      clear,
    }),
    [items, ready, add, setQuantity, remove, clear],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-sm rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-slate-200 sm:inset-x-auto sm:right-6 sm:bottom-6"
        >
          <div className="flex items-center gap-3">
            {toast.image ? (
              <img src={toast.image} alt="" className="h-14 w-14 rounded-xl object-cover" />
            ) : (
              <div className="h-14 w-14 rounded-xl bg-mist" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">✓ Added to cart</p>
              <p className="truncate text-sm font-semibold text-ink">{toast.name}</p>
            </div>
            <button type="button" onClick={() => setToast(null)} className="rounded-full p-1 text-slate-400 hover:text-ink" aria-label="Close">
              ✕
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link href="/cart" onClick={() => setToast(null)} className="btn-outline py-2">
              View cart
            </Link>
            <Link href="/checkout" onClick={() => setToast(null)} className="btn-primary py-2">
              Checkout
            </Link>
          </div>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
