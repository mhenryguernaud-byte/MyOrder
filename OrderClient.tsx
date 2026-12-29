"use client";

import { useActionState, useState } from "react";
import { lookupOrder, reportPayment, submitReview } from "@/app/actions/store";
import type { FormState } from "@/lib/types";

const initial: FormState = {};

export function CopyText({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard unavailable */
        }
      }}
      className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-ink ring-1 ring-slate-300 transition hover:ring-ink"
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}

export function TrackForm() {
  const [state, action, pending] = useActionState(lookupOrder, initial);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="orderNumber" className="label">
          Order number
        </label>
        <input id="orderNumber" name="orderNumber" required placeholder="MYO-250101-ABCDE" className="input uppercase" maxLength={30} />
      </div>
      <div>
        <label htmlFor="email" className="label">
          Email address
        </label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" maxLength={200} />
      </div>
      {state.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="btn-primary w-full py-3.5 text-base">
        {pending ? "Searching…" : "Track my order"}
      </button>
    </form>
  );
}

export function PaymentReferenceForm({ orderNumber, token }: { orderNumber: string; token: string }) {
  const [state, action, pending] = useActionState(reportPayment, initial);
  if (state.ok) return <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 ring-1 ring-emerald-200">{state.message}</div>;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <input type="hidden" name="token" value={token} />
      <input name="reference" required maxLength={200} placeholder="Transaction ID / hash / receipt number" className="input" />
      <input name="note" maxLength={300} placeholder="Optional note (amount sent, wallet or card used…)" className="input" />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button disabled={pending} className="btn-dark">
        {pending ? "Sending…" : "Submit payment reference"}
      </button>
      <p className="text-xs text-slate-500">Submitting a reference does not mark your order as paid — our team verifies every payment manually.</p>
    </form>
  );
}

export function ReviewForm({ orderNumber, token, productId, productName }: { orderNumber: string; token: string; productId: number; productName: string }) {
  const [state, action, pending] = useActionState(submitReview, initial);
  const [rating, setRating] = useState(5);
  if (state.ok) return <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 ring-1 ring-emerald-200">{state.message}</div>;
  return (
    <form action={action} className="space-y-3 rounded-2xl bg-sand p-5">
      <p className="font-semibold text-ink">{productName}</p>
      <input type="hidden" name="orderNumber" value={orderNumber} />
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={rating === i}
            aria-label={`${i} star${i > 1 ? "s" : ""}`}
            onClick={() => setRating(i)}
            className={`text-2xl transition ${i <= rating ? "text-amber-400" : "text-slate-300"}`}
          >
            ★
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input name="name" maxLength={60} placeholder="Your first name" className="input" />
        <input name="title" maxLength={100} placeholder="Review title (optional)" className="input" />
      </div>
      <textarea name="body" required minLength={10} maxLength={2000} rows={3} placeholder="What did you like? How is the quality?" className="input" />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button disabled={pending} className="btn-dark">
        {pending ? "Sending…" : "Submit review"}
      </button>
    </form>
  );
}
