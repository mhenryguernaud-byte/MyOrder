"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { Logo } from "@/components/Logo";

type Cat = { name: string; slug: string };

const NAV = [
  { href: "/shop", label: "Shop all" },
  { href: "/shop?filter=new", label: "New arrivals" },
  { href: "/shop?filter=sale", label: "Deals" },
  { href: "/track", label: "Track order" },
];

function SearchIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}

export function Header({ categories, announcement }: { categories: Cat[]; announcement: string }) {
  const { count, ready } = useCart();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/shop?q=${encodeURIComponent(term)}` : "/shop");
  }

  const searchBox = (
    <form onSubmit={onSearch} role="search" className="relative w-full">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        type="search"
        placeholder="Search products…"
        aria-label="Search products"
        className="input rounded-full bg-slate-50 pl-11"
      />
      <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
    </form>
  );

  return (
    <header className="sticky top-0 z-40">
      {announcement && (
        <div className="bg-ink px-4 py-2 text-center text-xs font-medium tracking-wide text-white/90">{announcement}</div>
      )}
      <div className="border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="container-x flex h-16 items-center gap-3 sm:h-20 sm:gap-6">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="-ml-2 rounded-lg p-2 text-ink lg:hidden"
            aria-label="Open menu"
            aria-expanded={open}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" /> : <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />}
            </svg>
          </button>
          <Link href="/" aria-label="MyOder home" className="shrink-0">
            <Logo />
          </Link>
          <div className="hidden max-w-xl flex-1 md:block">{searchBox}</div>
          <nav className="ml-auto hidden items-center gap-6 text-sm font-medium text-slate-700 lg:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="whitespace-nowrap transition hover:text-coral">
                {n.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/cart"
            className="relative ml-auto inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-soft lg:ml-0"
            aria-label={`Cart, ${ready ? count : 0} items`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5" aria-hidden="true">
              <path d="M6 7h12l-1 13H7L6 7Z" strokeLinejoin="round" />
              <path d="M9 7V6a3 3 0 0 1 6 0v1" strokeLinecap="round" />
            </svg>
            <span className="hidden sm:inline">Cart</span>
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-coral px-1 text-[11px] font-bold">{ready ? count : 0}</span>
          </Link>
        </div>
        <div className="container-x pb-3 md:hidden">{searchBox}</div>
        {categories.length > 0 && (
          <div className="hidden border-t border-slate-100 lg:block">
            <div className="container-x flex h-11 items-center gap-7 overflow-x-auto text-sm text-slate-600">
              {categories.map((c) => (
                <Link key={c.slug} href={`/shop?category=${c.slug}`} className="whitespace-nowrap transition hover:text-ink">
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
      {open && (
        <div className="border-b border-slate-200 bg-white shadow-lg lg:hidden">
          <nav className="container-x grid gap-1 py-4">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-xl px-3 py-3 font-semibold text-ink hover:bg-slate-50">
                {n.label}
              </Link>
            ))}
            <p className="mt-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Categories</p>
            {categories.map((c) => (
              <Link key={c.slug} href={`/shop?category=${c.slug}`} className="rounded-xl px-3 py-2.5 text-slate-700 hover:bg-slate-50">
                {c.name}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
