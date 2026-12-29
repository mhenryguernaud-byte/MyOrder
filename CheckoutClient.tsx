"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent, type InputHTMLAttributes } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { COUNTRIES, US_STATES } from "@/lib/constants";
import type { CheckoutPaymentMethod, PlaceOrderResult, PublicQuote } from "@/lib/types";
import { formatMoney, optionsLabel } from "@/lib/utils";

type Form = {
  customerName: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  address: string;
  address2: string;
  postalCode: string;
  deliveryInstructions: string;
  paymentMethod: string;
  website: string;
};

const REQUIRED: (keyof Form)[] = ["customerName", "email", "phone", "country", "state", "city", "address", "postalCode", "paymentMethod"];

export function CheckoutClient({ methods }: { methods: CheckoutPaymentMethod[] }) {
  const { items, ready, clear } = useCart();
  const router = useRouter();
  const [step, setStep] = useState<"details" | "review">("details");
  const [form, setForm] = useState<Form>({
    customerName: "",
    email: "",
    phone: "",
    country: "United States",
    state: "",
    city: "",
    address: "",
    address2: "",
    postalCode: "",
    deliveryInstructions: "",
    paymentMethod: methods[0]?.code ?? "",
    website: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<PublicQuote | null>(null);
  const [quoteError, setQuoteError] = useState(false);
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [placed, setPlaced] = useState(false);

  const payload = useMemo(() => items.map((i) => ({ productId: i.productId, options: i.options, quantity: i.quantity })), [items]);

  useEffect(() => {
    if (!ready || payload.length === 0) return;
    let cancelled = false;
    fetch("/api/cart/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: payload }) })
      .then((r) => (r.ok ? (r.json() as Promise<PublicQuote>) : Promise.reject(new Error("quote failed"))))
      .then((q) => {
        if (!cancelled) {
          setQuote(q);
          setQuoteError(false);
        }
      })
      .catch(() => {
        if (!cancelled) setQuoteError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [payload, ready]);

  function set<K extends keyof Form>(k: K, v: Form[K]) {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => {
      if (!e[k]) return e;
      const next = { ...e };
      delete next[k];
      return next;
    });
  }

  function validate() {
    const e: Record<string, string> = {};
    for (const k of REQUIRED) if (!form[k].trim()) e[k] = "This field is required";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = "Please enter a valid email address";
    if (form.phone && !/^[+()\-.\s\d]{7,30}$/.test(form.phone.trim())) e.phone = "Please enter a valid phone number";
    if (form.country === "United States" && form.postalCode && !/^\d{5}(-\d{4})?$/.test(form.postalCode.trim())) {
      e.postalCode = "Please enter a valid 5-digit ZIP code";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function goReview(ev: FormEvent) {
    ev.preventDefault();
    if (validate()) {
      setStep("review");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function submitOrder() {
    if (!agree) {
      setSubmitError("Please confirm that you agree to the terms to place your order.");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items: payload }),
      });
      const data = (await res.json()) as PlaceOrderResult;
      if (data.ok) {
        setPlaced(true);
        clear();
        router.push(`/order/${encodeURIComponent(data.orderNumber)}?token=${encodeURIComponent(data.token)}&placed=1`);
        return;
      }
      setSubmitError(data.error);
      if (data.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
        setErrors(data.fieldErrors);
        setStep("details");
      }
    } catch {
      setSubmitError("Network error — please check your connection and try again.");
    }
    setSubmitting(false);
  }

  const field = (k: keyof Form, label: string, props: InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={k} className="label">
        {label}
      </label>
      <input
        id={k}
        name={k}
        value={form[k]}
        onChange={(e) => set(k, e.target.value)}
        aria-invalid={Boolean(errors[k])}
        className={`input ${errors[k] ? "border-red-400 ring-4 ring-red-100" : ""}`}
        {...props}
      />
      {errors[k] && <p className="mt-1 text-xs font-medium text-red-600">{errors[k]}</p>}
    </div>
  );

  if (!ready) {
    return (
      <div className="container-x py-14">
        <div className="h-72 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  if (placed) {
    return (
      <div className="container-x py-28 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-coral border-t-transparent" />
        <p className="mt-4 font-semibold text-ink">Order placed! Opening your confirmation…</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-x py-24 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">Your cart is empty</h1>
        <p className="mt-2 text-slate-600">Add a few products before checking out.</p>
        <Link href="/shop" className="btn-primary mt-8">
          Browse products
        </Link>
      </div>
    );
  }

  const method = methods.find((m) => m.code === form.paymentMethod);
  const lines = quote?.lines ?? [];
  const hasIssues = lines.some((l) => !l.ok);
  const isUS = form.country === "United States";

  return (
    <div className="container-x py-10 sm:py-14">
      <nav className="text-sm text-slate-500">
        <Link href="/cart" className="hover:text-ink">
          Cart
        </Link>{" "}
        / <span className={step === "details" ? "font-semibold text-ink" : ""}>Details</span> /{" "}
        <span className={step === "review" ? "font-semibold text-ink" : ""}>Review & confirm</span>
      </nav>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Checkout</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div>
          {step === "details" ? (
            <form onSubmit={goReview} noValidate className="space-y-6">
              <section className="card p-6">
                <h2 className="text-lg font-bold text-ink">1. Contact information</h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">{field("customerName", "Full name", { autoComplete: "name", maxLength: 120 })}</div>
                  {field("email", "Email address", { type: "email", autoComplete: "email", maxLength: 200 })}
                  {field("phone", "Phone number", { type: "tel", autoComplete: "tel", maxLength: 30, placeholder: "+1 (555) 123-4567" })}
                </div>
              </section>

              <section className="card p-6">
                <h2 className="text-lg font-bold text-ink">2. Shipping address</h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="country" className="label">
                      Country
                    </label>
                    <select
                      id="country"
                      value={form.country}
                      onChange={(e) => {
                        set("country", e.target.value);
                        set("state", "");
                      }}
                      className="input"
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="state" className="label">
                      {isUS ? "State" : "State / Region"}
                    </label>
                    {isUS ? (
                      <select
                        id="state"
                        value={form.state}
                        onChange={(e) => set("state", e.target.value)}
                        className={`input ${errors.state ? "border-red-400 ring-4 ring-red-100" : ""}`}
                      >
                        <option value="">Select a state</option>
                        {US_STATES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="state"
                        value={form.state}
                        onChange={(e) => set("state", e.target.value)}
                        maxLength={60}
                        autoComplete="address-level1"
                        className={`input ${errors.state ? "border-red-400 ring-4 ring-red-100" : ""}`}
                      />
                    )}
                    {errors.state && <p className="mt-1 text-xs font-medium text-red-600">{errors.state}</p>}
                  </div>
                  {field("city", "City", { autoComplete: "address-level2", maxLength: 80 })}
                  {field("postalCode", isUS ? "ZIP code" : "Postal code", {
                    autoComplete: "postal-code",
                    maxLength: 12,
                    inputMode: isUS ? "numeric" : undefined,
                  })}
                  <div className="sm:col-span-2">
                    {field("address", "Street address", { autoComplete: "address-line1", maxLength: 200, placeholder: "House number and street name" })}
                  </div>
                  <div className="sm:col-span-2">{field("address2", "Apartment, suite, unit (optional)", { autoComplete: "address-line2", maxLength: 120 })}</div>
                  <div className="sm:col-span-2">
                    <label htmlFor="deliveryInstructions" className="label">
                      Delivery instructions (optional)
                    </label>
                    <textarea
                      id="deliveryInstructions"
                      value={form.deliveryInstructions}
                      onChange={(e) => set("deliveryInstructions", e.target.value)}
                      rows={3}
                      maxLength={500}
                      placeholder="Gate code, leave with the front desk…"
                      className="input"
                    />
                  </div>
                </div>
              </section>

              <section className="card p-6">
                <h2 className="text-lg font-bold text-ink">3. Payment method</h2>
                <p className="mt-1 text-sm text-slate-600">Nothing is charged now. You&apos;ll receive secure payment instructions right after placing your order.</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {methods.map((m) => (
                    <label
                      key={m.code}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${form.paymentMethod === m.code ? "border-ink ring-2 ring-ink/10" : "border-slate-200 hover:border-slate-400"}`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={m.code}
                        checked={form.paymentMethod === m.code}
                        onChange={() => set("paymentMethod", m.code)}
                        className="mt-1 accent-[#0b1f3a]"
                      />
                      <span>
                        <span className="block font-semibold text-ink">{m.name}</span>
                        <span className="block text-xs text-slate-500">
                          {m.kind === "card" ? "Secure payment link sent by email" : `Wallet address shown after ordering${m.network ? ` · ${m.network}` : ""}`}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
                {methods.length === 0 && <p className="mt-3 text-sm text-red-600">No payment method is available right now. Please contact us.</p>}
                {errors.paymentMethod && <p className="mt-2 text-xs font-medium text-red-600">{errors.paymentMethod}</p>}
              </section>

              {/* Honeypot (hidden from humans) */}
              <input
                type="text"
                name="website"
                value={form.website}
                onChange={(e) => set("website", e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              {Object.keys(errors).length > 0 && <p className="text-sm font-medium text-red-600">Please correct the highlighted fields.</p>}
              <button type="submit" className="btn-primary w-full py-4 text-base sm:w-auto sm:px-10">
                Review my order →
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <section className="card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-ink">Contact & shipping</h2>
                  <button type="button" onClick={() => setStep("details")} className="text-sm font-semibold text-coral hover:underline">
                    Edit
                  </button>
                </div>
                <div className="mt-4 grid gap-6 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Contact</p>
                    <p className="mt-1 font-semibold text-ink">{form.customerName}</p>
                    <p className="text-slate-600">{form.email}</p>
                    <p className="text-slate-600">{form.phone}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Ship to</p>
                    <p className="mt-1 text-slate-700">{form.address}</p>
                    {form.address2 && <p className="text-slate-700">{form.address2}</p>}
                    <p className="text-slate-700">
                      {form.city}, {form.state} {form.postalCode}
                    </p>
                    <p className="text-slate-700">{form.country}</p>
                  </div>
                  {form.deliveryInstructions && (
                    <div className="sm:col-span-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Delivery instructions</p>
                      <p className="mt-1 whitespace-pre-line text-slate-700">{form.deliveryInstructions}</p>
                    </div>
                  )}
                </div>
              </section>

              <section className="card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-ink">Payment method</h2>
                  <button type="button" onClick={() => setStep("details")} className="text-sm font-semibold text-coral hover:underline">
                    Change
                  </button>
                </div>
                <p className="mt-3 font-semibold text-ink">{method?.name}</p>
                <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
                  <p className="font-semibold">How payment works</p>
                  <ol className="mt-2 list-decimal space-y-1 pl-5">
                    <li>Place your order — nothing is charged on this website.</li>
                    <li>
                      {method?.kind === "crypto"
                        ? "You'll immediately see the wallet address and network to use (also sent by email)."
                        : "We'll email you a secure payment link from our payment partner."}
                    </li>
                    <li>Our team manually verifies your payment, then prepares and ships your order.</li>
                  </ol>
                  <p className="mt-3 text-xs">🔒 Never send your card number, CVV or banking credentials by email. MyOder will never ask for them.</p>
                </div>
              </section>

              <section className="card p-6">
                <label className="flex items-start gap-3 text-sm text-slate-700">
                  <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#ff6b4a]" />
                  <span>
                    I agree to the{" "}
                    <Link href="/info/terms" target="_blank" className="font-medium underline">
                      Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link href="/info/privacy" target="_blank" className="font-medium underline">
                      Privacy Policy
                    </Link>
                    , and I understand my order will be processed once my payment has been verified.
                  </span>
                </label>
                {submitError && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{submitError}</p>}
                <button
                  type="button"
                  onClick={submitOrder}
                  disabled={submitting || hasIssues || !quote}
                  className="btn-primary mt-5 w-full py-4 text-base"
                >
                  {submitting ? "Placing your order…" : `Place order${quote ? ` · ${formatMoney(quote.totalCents)}` : ""}`}
                </button>
                <button type="button" onClick={() => setStep("details")} className="mt-3 w-full text-sm font-medium text-slate-500 hover:text-ink">
                  ← Back to details
                </button>
              </section>
            </div>
          )}
        </div>

        <aside className="card h-fit p-6 lg:sticky lg:top-40">
          <h2 className="text-lg font-bold text-ink">Order summary</h2>
          <ul className="mt-4 divide-y divide-slate-100">
            {items.map((item) => {
              const line = lines.find((l) => l.key === item.key);
              const unit = line?.ok ? line.unitPriceCents : item.priceCents;
              const opts = optionsLabel(item.options);
              return (
                <li key={item.key} className="flex gap-3 py-3">
                  <div className="relative shrink-0">
                    {item.image ? <img src={item.image} alt="" className="h-16 w-16 rounded-lg object-cover" /> : <div className="h-16 w-16 rounded-lg bg-mist" />}
                    <span className="absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-bold text-white">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold text-ink">{item.name}</p>
                    {opts && <p className="text-xs text-slate-500">{opts}</p>}
                    <p className="text-xs text-slate-500">{formatMoney(unit)} each</p>
                    {line && !line.ok && <p className="text-xs font-medium text-red-600">{line.issue}</p>}
                  </div>
                  <p className="text-sm font-semibold whitespace-nowrap">{formatMoney(unit * item.quantity)}</p>
                </li>
              );
            })}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Subtotal</dt>
              <dd>{quote ? formatMoney(quote.subtotalCents) : "…"}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Shipping</dt>
              <dd>{quote ? (quote.shippingCents === 0 ? "Free" : formatMoney(quote.shippingCents)) : "…"}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-ink">
              <dt>Total (USD)</dt>
              <dd>{quote ? formatMoney(quote.totalCents) : "…"}</dd>
            </div>
          </dl>
          {quoteError && <p className="mt-3 text-xs text-red-600">We couldn&apos;t refresh prices. Please check your connection.</p>}
          {hasIssues && (
            <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">
              Some items are unavailable.{" "}
              <Link href="/cart" className="font-semibold underline">
                Update your cart
              </Link>{" "}
              to continue.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
