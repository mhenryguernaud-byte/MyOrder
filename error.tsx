"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-[60vh] place-items-center px-4 py-20 text-center">
      <div>
        <p className="text-5xl">😕</p>
        <h1 className="mt-4 text-2xl font-bold text-ink">Something went wrong</h1>
        <p className="mt-2 text-slate-600">Please try again. If the problem persists, contact our support team.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            Try again
          </button>
          <Link href="/" className="btn-outline">
            Go home
          </Link>
        </div>
        {error.digest && <p className="mt-4 text-xs text-slate-400">Reference: {error.digest}</p>}
      </div>
    </div>
  );
}
